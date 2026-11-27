-- BitByBit initial schema.
--
-- Design: each user's app state is stored as one validated JSON document
-- (mirrors src/domain/types.ts). Statistics are derived client-side from the
-- records, exactly as in guest mode. Writes go through save_state(), which
-- enforces optimistic concurrency so one device can't silently overwrite
-- another's newer data. Normalized tables can be introduced later when
-- server-side analytics or validated rewards need them.

-- ---------------------------------------------------------------------------
-- User state
-- ---------------------------------------------------------------------------
create table public.user_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null,
  revision   integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  constraint state_is_object check (jsonb_typeof(state) = 'object'),
  constraint state_has_version check (state ? 'version'),
  constraint state_size check (pg_column_size(state) < 2000000)
);

alter table public.user_state enable row level security;

create policy "Users can read their own state"
  on public.user_state for select
  to authenticated
  using (user_id = (select auth.uid()));

-- No insert/update/delete policies: writes only through save_state().
revoke insert, update, delete on public.user_state from anon, authenticated;

-- Save the caller's state if `p_expected_revision` matches the stored one
-- (0 = first save). Returns the new revision, or raises 40001 on conflict.
create function public.save_state(p_state jsonb, p_expected_revision integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  new_revision integer;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if p_expected_revision = 0 then
    insert into public.user_state (user_id, state)
    values (uid, p_state)
    on conflict (user_id) do nothing
    returning revision into new_revision;
  else
    update public.user_state
       set state = p_state, revision = revision + 1, updated_at = now()
     where user_id = uid and revision = p_expected_revision
    returning revision into new_revision;
  end if;

  if new_revision is null then
    raise exception 'revision conflict' using errcode = '40001';
  end if;
  return new_revision;
end;
$$;

revoke all on function public.save_state(jsonb, integer) from public, anon;
grant execute on function public.save_state(jsonb, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Feedback (signed-in users only, rate limited)
-- ---------------------------------------------------------------------------
create table public.feedback (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('bug', 'idea', 'question', 'other')),
  question_id text check (question_id is null or char_length(question_id) <= 100),
  message     text not null check (char_length(message) between 1 and 2000),
  created_at  timestamptz not null default now()
);

create index feedback_user_created_idx on public.feedback (user_id, created_at desc);

alter table public.feedback enable row level security;

create policy "Users can submit their own feedback"
  on public.feedback for insert
  to authenticated
  with check (user_id = (select auth.uid()));

-- Users can't read feedback back (including others'); the team reads it with the service role.

create function public.feedback_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.feedback
       where user_id = new.user_id and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'feedback rate limit exceeded' using errcode = '54000';
  end if;
  return new;
end;
$$;

create trigger feedback_rate_limit
  before insert on public.feedback
  for each row execute function public.feedback_rate_limit();

-- ---------------------------------------------------------------------------
-- Account deletion
-- ---------------------------------------------------------------------------
-- Deletes the caller's auth user; user_state and feedback cascade.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
