-- Privacy-conscious beta telemetry.
--
-- metric_daily: anonymous daily counters (event, day, count). No user ids, device ids, IPs or
--   free text are stored, so a row can't be traced back to a person.
-- client_errors: de-duplicated crash reports (scrubbed message, file, route, release), counted
--   per day. No user ids, IPs, URLs with query strings, or page content.
--
-- Clients can only call the two functions below; nobody can read the tables through the API.
-- The team reads them in the Supabase dashboard (see supabase/queries/beta-metrics.sql).

-- ---------------------------------------------------------------------------
-- Daily counters
-- ---------------------------------------------------------------------------
create table public.metric_daily (
  day   date    not null,
  event text    not null check (event in (
          'active_day', 'active_day_installed', 'new_profile',
          'returned_day_1', 'returned_week_2', 'returned_month_2',
          'daily_challenge_done', 'habit_logged', 'practice_done', 'session_logged'
        )),
  count integer not null default 0 check (count >= 0),
  primary key (day, event)
);

alter table public.metric_daily enable row level security;
revoke all on public.metric_daily from anon, authenticated;

create function public.record_metric(p_event text, p_day date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  utc_today date := (now() at time zone 'utc')::date;
begin
  -- Local dates can be a day either side of UTC; anything else is ignored rather than stored.
  if p_day is null or p_day < utc_today - 1 or p_day > utc_today + 1 then
    return;
  end if;
  insert into public.metric_daily (day, event, count)
  values (p_day, p_event, 1)
  on conflict (day, event) do update
    set count = public.metric_daily.count + 1
    -- Caps how far one client could inflate a counter.
    where public.metric_daily.count < 100000;
end;
$$;

revoke execute on function public.record_metric(text, date) from public;
grant execute on function public.record_metric(text, date) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Error reports
-- ---------------------------------------------------------------------------
create table public.client_errors (
  day         date        not null,
  fingerprint text        not null check (char_length(fingerprint) between 1 and 64),
  message     text        not null check (char_length(message) between 1 and 300),
  source      text        check (source is null or char_length(source) <= 300),
  route       text        check (route is null or char_length(route) <= 100),
  release     text        check (release is null or char_length(release) <= 40),
  count       integer     not null default 1 check (count >= 0),
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  primary key (day, fingerprint)
);

alter table public.client_errors enable row level security;
revoke all on public.client_errors from anon, authenticated;

create function public.report_client_error(
  p_fingerprint text, p_message text, p_source text, p_route text, p_release text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  utc_today date := (now() at time zone 'utc')::date;
begin
  -- At most 500 distinct errors a day, so a misbehaving client can't fill the table.
  if not exists (select 1 from public.client_errors where day = utc_today and fingerprint = p_fingerprint)
     and (select count(*) from public.client_errors where day = utc_today) >= 500 then
    return;
  end if;
  insert into public.client_errors (day, fingerprint, message, source, route, release)
  values (utc_today, left(p_fingerprint, 64), left(p_message, 300), left(p_source, 300), left(p_route, 100), left(p_release, 40))
  on conflict (day, fingerprint) do update
    set count = public.client_errors.count + 1, last_seen = now()
    where public.client_errors.count < 100000;
end;
$$;

revoke execute on function public.report_client_error(text, text, text, text, text) from public;
grant execute on function public.report_client_error(text, text, text, text, text) to anon, authenticated;
