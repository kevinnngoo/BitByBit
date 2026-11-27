# Changelog

## 0.2.0: Accounts-ready, focus timer, achievements
- Question bank: 52 → 118 original questions; all 133 code checks pass on a real JDK. New `predict()`/`choice()` helpers generate the shown snippet from the verified program.
- Focus timer: start/pause/resume/cancel/finish, timestamp-based (survives refresh, sleep, background tabs), logs a coding session on the day it started.
- Achievements (10, derived and unfarmable) and a this-week/last-week recap on Progress.
- Accounts and cloud sync (Supabase), off until env vars are set: magic-link sign-in, guest→account merge, conflict-safe background sync, sign out, account deletion.
- SQL migration with row-level security, optimistic-concurrency `save_state()`, rate-limited feedback, `delete_my_account()`; verified in PGlite.
- Feedback form and question reports sent to the team when signed in.
- Draft privacy policy and terms (need legal review).
- `npm run build:static` + `scripts/prepare-preview.mjs` for a fully static build.

## 0.1.0: First vertical slice
- Onboarding (goal, Java level/topics, daily time, frequency, identity, optional extra habits) leading straight into the first challenge.
- Daily 5-question Java challenge: syntax-highlighted code, immediate feedback, explanations, keyboard shortcuts, resume after refresh, question reports.
- 52 original Java questions across 23 topics; 48 verified by compiling and running on a JDK.
- Habit engine: min/full goals, daily/weekday/N×-per-week schedules with history, manual logging with undo and backfill, archive/delete.
- Coding sessions upgrade the coding habit to full at the goal's minutes.
- Practice by topic, mistake review, topic standings, session history.
- Bit Calendar with shape-coded minimum/full days, keyboard navigation, and day detail; schedule-aware streaks; 28-day consistency; derived XP and levels.
- Landing page, light/dark themes, responsive layout, data export and erase.
