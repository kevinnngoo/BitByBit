-- Feedback from people without an account.
--
-- Guests can't touch the feedback table. They call one function that checks and limits what they send:
--   * 10 messages a day per network (an IPv4 address, or an IPv6 /64)
--   * 200 a day from all guests together, which caps the damage if someone uses many networks
--
-- The network address is never stored. We keep a hash of it with a random key that changes daily, and
-- delete both when the first feedback of a later day arrives. Backups skip both tables.
--
-- Apply this BEFORE deploying the app version that offers feedback to guests.

-- A null user_id means "sent by a guest". The insert policy still requires user_id = auth.uid(), so
-- signed-in users can't write such rows directly.
alter table public.feedback alter column user_id drop not null;

create table public.guest_feedback_days (
  day   date    primary key,
  key   uuid    not null default gen_random_uuid(),
  total integer not null default 0
);

create table public.guest_feedback_senders (
  day    date    not null references public.guest_feedback_days (day) on delete cascade,
  sender text    not null,
  count  integer not null default 0,
  primary key (day, sender)
);

alter table public.guest_feedback_days enable row level security;
alter table public.guest_feedback_senders enable row level security;
revoke all on public.guest_feedback_days, public.guest_feedback_senders from anon, authenticated;

create function public.submit_guest_feedback(p_kind text, p_message text, p_question_id text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today      date := (now() at time zone 'utc')::date;
  day_key    uuid;
  day_total  integer;
  sent       integer;
  address    inet;
begin
  delete from public.guest_feedback_days where day < today;

  -- Both counters are bumped first and checked after. If a limit is hit, the exception undoes the
  -- bump too, and two requests at the same moment can't both slip under the limit.
  insert into public.guest_feedback_days as d (day, total) values (today, 1)
  on conflict (day) do update set total = d.total + 1
  returning d.key, d.total into day_key, day_total;
  if day_total > 200 then
    raise exception 'guest feedback rate limit exceeded' using errcode = '54000';
  end if;

  -- Set by Cloudflare in front of Supabase, which overwrites whatever the caller sent.
  -- x-forwarded-for isn't used: callers can put anything at the start of it.
  begin
    address := (nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip')::inet;
  exception when others then
    address := null; -- missing or malformed: the overall cap still applies
  end;

  if address is not null then
    if family(address) = 6 then
      address := network(set_masklen(address, 64));
    end if;
    insert into public.guest_feedback_senders as s (day, sender, count)
    values (today, encode(sha256(convert_to(day_key::text || host(address), 'UTF8')), 'hex'), 1)
    on conflict (day, sender) do update set count = s.count + 1
    returning s.count into sent;
    if sent > 10 then
      raise exception 'guest feedback rate limit exceeded' using errcode = '54000';
    end if;
  end if;

  -- The table's own checks cover the kind and the length.
  insert into public.feedback (user_id, kind, message, question_id)
  values (null, p_kind, btrim(p_message), p_question_id);
end;
$$;

revoke all on function public.submit_guest_feedback(text, text, text) from public;
grant execute on function public.submit_guest_feedback(text, text, text) to anon, authenticated;
