# BitByBit: handoff to Claude Code

Read this first, then `CLAUDE.md` (working rules) and `docs/` (vision, roadmap, backlog, architecture).
The full original brief is in `docs/ORIGINAL_BRIEF.md`.

## What BitByBit is
A daily learning-habit app for developers: **"Become a better developer, five minutes at a time."**
A five-question Java challenge each day, flexible minimum and full goals, streaks that follow your
schedule, and a pixel Bit Calendar. It's a niche-first launch for CS students and junior developers, and a
bootstrapped consumer product (freemium later). The long-term vision is a broader Atomic Habits–style
growth platform.

## Current state
Everything below is implemented and covered by automated tests. It runs in production at
https://bitbybit-fawn.vercel.app (invite-only beta, Supabase `osyxikcnefwqnekfcigm`); guest mode still works
with no backend. What has and hasn't been exercised on production is tracked in
`docs/audit/2026-12-10-production-readiness.md` §1, with the open findings and the roadmap.

| Area | What exists |
| --- | --- |
| Onboarding | Language, level or topics, daily time, frequency, identity, optional Workout/Reading habits. Ends by launching the first challenge. |
| Daily challenge | 5 questions per local date (`daily:java:YYYY-MM-DD`), questions at the learner's level (`src/domain/selection.ts`), up to two spaced reviews (`src/domain/review.ts`; why: `docs/decisions/0004-question-selection.md`), write-once answers, resume after refresh, keyboard 1–4/Enter, explanations, question reports. |
| Question bank | **349 original questions**: Java 118, Python 83, JavaScript 83, SQL 65. Status, writing rules and targets: `docs/CURRICULUM.md`. Authoring helpers `predict()` and `choice()` in `src/content/java-helpers.ts`. |
| Habit engine | Min/full goals; daily, specific-weekday and N×/week schedules with history (edits apply from today); manual logging with undo; 7-day backfill; archive and delete. |
| Coding sessions | Log outside work with language and project; edit or delete any time; date any day up to today. Minutes on a day add up, and reaching the full-goal minutes upgrades to full (inside the 7-day window). |
| Habit pages & journal | `/habit?id=` (`src/features/habit/habit-view.tsx`): 7/30/90/365/all-time stats (`src/domain/habit-stats.ts`), calendar and a journal of entries (`src/features/journal/entry-dialog.tsx`). Several entries a day, any past date, edit/delete. "Counts as: Min · Full · Just a note". The programming habit's journal is its sessions plus daily challenges. All free. |
| Credit rules | `src/domain/credit.ts`: credit is stored on entries/sessions and derived per day by `effectiveCompletions`. It is earned only inside the 7-day window, can only go down outside it, resets when a record moves to another date, and is removed with the record. Tested in `src/domain/journal.test.ts`. |
| Sync model (v3) | Records carry `rev/updatedAt/editedBy`; deletions leave tombstones. `src/sync/merge.ts` is a deterministic, commutative, associative, idempotent merge (`src/domain/versioning.ts` orders versions); deleted entries never reappear. v2 data migrates on load (`src/storage/local.ts`, fixture test). Tombstone cleanup is documented in the design spec §5.7, not built. |
| Focus timer | `/focus`: start/pause/resume/cancel/finish, timestamp-based (survives refresh and sleep), logs a session on the start date. |
| Progress | Bit Calendar (shape-coded min/full/missed, arrow-key navigation, day detail), schedule-aware streaks, 28-day consistency, this week vs. last week, 10 achievements, XP and levels. All derived, never stored. |
| Languages | Java, Python, JavaScript, SQL (`src/content/languages.ts`, topics per language in `src/content/topics.ts`, banks in `*-questions.ts`). Active language in `profile.language`; daily challenge, path, practice and review use it. One rewarded daily per date. Verified by `src/content/other-languages.verify.test.ts`. |
| Pro / billing | `src/domain/plan.ts` (rules), `src/sync/plan.ts` (client entitlement + checkout/portal calls), `src/server/billing.ts` + `src/app/api/billing/*/route.server.ts` (Stripe), `supabase/migrations/20261204000000_entitlements.sql`. Pricing at `/pricing`, Plan card on Profile, Insights on Progress. Inert until env vars are set (README "Enabling payments"); until then Pro is free for everyone. |
| Learning path | Practice shows 4 units / 23 skills in curriculum order. One-topic lessons (`startPractice({kind:"lesson"})`, ids `practice:lesson:<topic>:…`). Progress uses the same four standings as the skill map (`topicPerformance` via `skillMapFor`); the path is the map read in curriculum order (`src/domain/path.ts`) and its "Next" is the map's suggestion. Nothing is locked. |
| Mobile / PWA | `public/manifest.webmanifest`, icons in `public/icons` + `src/app/apple-icon.png` (regenerate with `node scripts/generate-icons.mjs`), `public/sw.js` (network-first pages, cache-first hashed assets, never cross-origin), registered in production only. Install hint on Profile. Pinned answer bar on phones. |
| Practice | Tabs for the path, study plans (one per curriculum group) and the question library (search; topic, difficulty, type and status filters; "Try" one question or practise five from the list, via `startPractice({kind:"pick"})`). Mistake review and history. Logic in `src/domain/library.ts`. |
| Design system | `DESIGN.md` is the source of truth (hybrid direction: Studio frame, Pixel heart, RPG map). Skill map at `/map`, focus-mode lesson screen with a side-by-side code pane on desktop, the Bit companion (`src/components/brand/bit.tsx`) and the four-step Bit Calendar fill moment. |
| Accounts & sync | Supabase magic link, guest→account merge after the person agrees (`docs/decisions/0001-sign-in-consent.md`), conflict-safe background sync, pull on focus, sign out (clears device), delete account, feedback form, question reports to the cloud. Local data belongs to the last account that synced (`src/sync/ownership.ts`). Signing in as someone else sets it aside under its owner's id instead of merging it. It is given back (with unsynced changes) when that account signs in on the device again, expires after 30 days, and "Erase all data" removes it. |
| Database | `supabase/migrations/20261127000000_init.sql`: `user_state` (RLS, writes only via `save_state()` with optimistic concurrency), rate-limited `feedback`, `delete_my_account()`. `20261209000000_state_version_guard.sql` makes `save_state()` refuse older state versions (22023); the app then asks for a reload. Saves over the 2 MB `state_size` limit (23514) tell the person to export; Profile warns from 1.2 MB (`src/storage/size.ts`). Migrations through `20261209…` are applied to production; the two `20261228…` ones (least privilege, guest feedback) were applied on 2026-12-28. |
| Recovery | `src/app/error.tsx` / `global-error.tsx` show an error screen (try again, reload, download raw data). A tab left open across a deploy can't load code that no longer exists, and Next then waits forever instead of throwing, so `src/features/errors/stale-assets.tsx` watches for failed loads of the app's own scripts and stylesheets: it reloads once (guarded, online only), then shows a Reload message instead of a blank page. Profile → Import a backup merges an export like a second device (`src/storage/import.ts`). |
| Pages | Landing (no invented claims), `/privacy` and `/terms` (drafts; owner details in `src/lib/legal.ts`), light/dark, responsive with bottom nav on mobile and sidebar on desktop. |
| Tooling | Vitest, Playwright (desktop + mobile), GitHub Actions CI, static export (`build:static`) + `scripts/prepare-preview.mjs`. |

### Verification (Dec 10, 2026)
- `npm run check`: typecheck, lint, 232 unit tests, production build. All pass.
- `npm run verify:questions`: 241 checks (JDK, Python, Node, PGlite SQL/RLS, the journal release regression
  suite). All pass. On Windows the Python checks use `python` (override with `PYTHON`).
- `npm run test:e2e`: 32 Playwright tests on desktop and mobile projects. All pass in CI (locally,
  `e2e/new-features.spec.ts:44` fails when `.env.local` turns accounts on).
- Audit of the production build (axe WCAG 2.1 A/AA + best practice, light and dark, 375 and 1440 px; overflow
  at 320–1440 px; console errors; PWA manifest, icons and service worker; offline reloads of every app route
  and answering offline): no findings after the fixes in `d0f39d5`. Accounts, sync and Stripe can only be
  exercised end to end once Supabase and Stripe test keys exist.
- `npm audit --omit=dev`: 0 vulnerabilities.

## Getting it running locally
```bash
unzip bitbybit.zip && cd bitbybit
npm install                      # Node 22+
npm run dev                      # http://localhost:3000
npm run check                    # before every commit
npx playwright install chromium  # once, then: npm run build && npm run test:e2e
                                 # (or PW_CHANNEL=chrome to use installed Chrome)
npm run verify:questions         # needs a JDK (17+) on PATH; also runs PGlite SQL tests
```
Push to your own GitHub: `git remote add origin <url> && git push -u origin main`.

## What needs YOU (not code)
Controlled beta status and the full owner checklist: **`docs/BETA.md`**. Shareable tester checklist: `docs/BETA_TESTERS.md`.
- Live: https://bitbybit-fawn.vercel.app (Vercel `bitbybit`, Hobby). Supabase `osyxikcnefwqnekfcigm` has all migrations
  including `beta_telemetry` (applied via the connector; the CLI needs `supabase migration repair` before `db push`).
1. Supabase Auth: Site URL + redirect URLs, turn off "Allow new users to sign up", custom SMTP (Resend needs a domain).
2. Fill in `src/lib/legal.ts` (operator, contact email, governing law) and get a legal review.
3. Stripe stays in test mode and unset on Vercel. Going live is your call, after legal review and moving off Vercel Hobby.
4. Check the name, domain and trademark for "BitByBit" before committing to the brand.

## Suggested next steps for Claude Code (in order)
1. Once Supabase Auth is configured: test sign-in, invites, sync across two devices, and account deletion on production.
   Add a Playwright test against a local Supabase (`supabase start`) if Docker is available.
2. Watch `supabase/queries/beta-metrics.sql` (activation, D1/week-2 returns, errors, feedback) during the beta.
3. Add tombstones in sync so deletions can't reappear after concurrent edits (`src/sync/merge.ts`).
4. Next question batches (`docs/CURRICULUM.md`), and check whether people learn (`docs/LEARNING_METRICS.md`).
5. Add opt-in reminders (never guilt-based). Bump `VERSION` in `public/sw.js` if caching changes.
6. Monetization only after retention is proven, and never live without approval.

## Key decisions (and why)
- **Pure domain layer** (`src/domain/`): every rule is `(state, ctx) => state` with explicit `today`/`now`, so it's testable and portable to a server.
- **Derived stats.** XP, streaks, consistency and achievements are computed from records, so rewards can't be duplicated or drift.
- **Completions by source** (manual / challenge / session), unique per habit-day-source. The effective level is the max.
- **LocalDate strings** for habit days (user's timezone via `Intl`, UTC math for arithmetic). This avoids DST bugs.
- **One JSON document per user** in the cloud (simple and cheap). Move to normalized tables when server analytics or validated rewards need them.
- **Local-first UI**: instant and offline. Sync runs in the background and is inert without env vars.
- **Next.js 16 with Cache Components** (read `node_modules/next/dist/docs/` for new APIs). The static export turns Cache Components off.
- **No AI calls for challenges, and no code execution.** Questions are curated and verified offline.

## Known limitations
- Without Supabase, data lives in one browser; clearing site data erases it (Profile → Export works).
- The claude.ai artifact preview can't download exports, and a refresh may return to the landing page.
- The timezone is fixed at setup (Profile offers a one-tap switch when the device differs).
- The legal pages are unreviewed drafts.

## Map of the code
```
src/domain/       rules: types (Zod), schedule, completions, progress, challenge, xp, timer, achievements, state
src/content/      question bank (java-questions.ts, java-questions-2.ts), helpers, topics, JDK verify test
src/storage/      versioned localStorage (parse/migrate/validate/backup)
src/store/        React binding (useSyncExternalStore), dispatch, change hooks for sync
src/sync/         merge, reconcile (pure, tested), engine (Supabase), supabase client
src/features/     UI per screen: today, challenge, practice, focus, progress, profile, account, onboarding, calendar
src/app/          routes: / (landing), /start, /today, /practice, /challenge, /focus, /progress, /profile, /privacy, /terms, /auth/callback
supabase/         migrations + PGlite tests
e2e/              Playwright journeys
docs/             PRODUCT_VISION, ROADMAP, BACKLOG, ARCHITECTURE, ORIGINAL_BRIEF
```
