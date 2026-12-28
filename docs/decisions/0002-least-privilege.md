# 2. Database roles get only what the app uses

2026-12-28. Code: `supabase/migrations/20261228000000_least_privilege.sql`.

## The problem

The browser talks to Postgres directly, as the role `anon` (guest) or `authenticated` (signed in). Two layers protect data:

- **Grants** decide whether a role may use a table at all.
- **Row-level security (RLS)** decides which rows it sees.

Supabase grants everything on new tables and leaves the work to RLS. But RLS doesn't apply to `TRUNCATE`, which empties a table, and one
forgotten policy would expose one. We know of no way to reach `TRUNCATE` through Supabase's API, so this was a missing safety layer, not an open hole.

## What we chose

Revoke everything, then grant by name: signed-in users may read `user_state` and `entitlements` (their own rows) and insert three columns of
`feedback`. New tables, sequences and functions start with no access.

Granting *columns* closed a small real gap. A signed-in user could set `created_at` to last year, and the hourly feedback limit counts recent
messages, so backdated ones never counted.

## How it stays true

A test lists every permission the browser roles hold and compares it with an exact list. Adding a table or a grant fails until someone
updates that list on purpose. The test database now copies Supabase's generous defaults; before, it was stricter than production, which is
why the tests never noticed.

## The lesson

Start closed and open what you need. And make the test environment as permissive as production, or it will hide exactly this kind of mistake.
