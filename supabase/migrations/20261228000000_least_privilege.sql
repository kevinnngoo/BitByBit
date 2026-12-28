-- Give the browser roles only the table access the app uses.
--
-- Supabase grants ALL on new public tables to anon and authenticated and relies on row-level
-- security. RLS doesn't cover TRUNCATE, REFERENCES or TRIGGER, and a forgotten policy would leave a
-- table open. So: take everything away, then grant what's needed by name.
--
-- Safe to apply before or after the app is deployed: nothing the app does today loses access.

revoke all on public.user_state, public.entitlements, public.feedback from anon, authenticated;

-- Row-level security still limits these to the caller's own row.
grant select on public.user_state, public.entitlements to authenticated;

-- Only the columns the form sends. user_id and created_at come from their defaults: a caller who could
-- choose created_at could backdate messages and dodge the hourly limit.
grant insert (kind, message, question_id) on public.feedback to authenticated;

-- New tables, sequences and functions start closed. Migrations must grant access on purpose.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;
