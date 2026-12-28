# Architecture

Modular monolith in one Next.js app: public landing page + app routes.

```
src/
  app/                  routes: / (landing), /start (onboarding), (app)/today|practice|challenge|progress|profile
  domain/               pure business logic, no React or storage
    types.ts            Zod schemas = source of truth for persisted state
    schedule.ts         schedules + history ("which schedule applied on date X")
    completions.ts      upsert/undo/dedupe; effective level across sources
    progress.ts         day status, streaks, consistency, week progress
    challenge.ts        deterministic selection, answering, scoring, mistakes, topic standing
    xp.ts               derived XP + levels
    state.ts            state transitions (onboarding, logging, challenges, sessions, habit CRUD)
  content/              question bank (TS data validated by Zod) + JDK verification test
  storage/local.ts      versioned localStorage (parse/migrate/validate/backup)
  store/app-store.ts    React binding: useSyncExternalStore, dispatch(pureTransition), cross-tab sync
  features/             UI by feature (today, challenge, practice, progress, profile, calendar, onboarding)
  components/           brand + UI primitives (Button, Card, Dialog, ...)
  lib/                  dates (timezone-safe LocalDate math), theme, cn
e2e/                    Playwright journeys (desktop + mobile)
```

## Key decisions
- **Derived stats.** XP, streaks, and consistency are computed from records, so rewards are idempotent and can't drift.
- **Completions by source.** `manual | challenge | session`, unique per habit-day-source; effective level = max.
- **LocalDate strings** for habit days; UTC-based calendar arithmetic (no DST bugs); `Intl` for "today in zone".
- **Deterministic daily challenge** id `daily:java:<date>`, seeded selection; question ids are frozen on the attempt so refresh/resume is stable.
- **Persistence boundary.** Domain transitions are `(state, ctx) => state`. Moving to Supabase means
  replacing `storage/` + `store/` with server actions that run the same validation and transitions
  server-side (rewards must be validated server-side then).
- **Cache Components.** All pages prerender a static shell; user data loads client-side.
- **No syntax-highlighting dependency.** A small Java tokenizer (`features/code/highlight.ts`).

## Cloud sync (Supabase)
- `supabase/migrations`: `user_state` (one validated JSON document per user, RLS select-own, no direct
  writes), `save_state(state, expected_revision)` with optimistic concurrency, rate-limited `feedback`,
  `delete_my_account()`. Tested in PGlite: `npm run verify:questions` runs `supabase/tests` too.
- `src/sync/reconcile.ts` (pure): upload / adopt / merge / conflict-retry. `src/sync/merge.ts`: union by
  record id, never drops activity. `src/sync/engine.ts`: auth listener, debounced push, pull on focus.
- Local state stays the UI's source of truth (instant, offline). Off entirely when env vars are unset.
- Trade-off: a document per user is simple and cheap. Move to normalized tables when server-side
  analytics, leaderboards, or validated rewards need them.

## Decision notes
Why sign-in, database permissions and guest feedback work the way they do: `docs/decisions/`.
