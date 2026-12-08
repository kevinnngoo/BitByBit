# BitByBit: handoff

Read this first, then `CLAUDE.md` (working rules) and `docs/` (vision, roadmap, backlog, architecture).
The original brief is in `docs/ORIGINAL_BRIEF.md`. Latest changes are in `CHANGELOG.md`.

## What BitByBit is
A daily learning-habit app for developers: **"Become a better developer, five minutes at a time."**
Pick a language (Java, Python, JavaScript or SQL), answer a five-question challenge each day, follow a
Duolingo-style learning path of short lessons, and track the habit with flexible minimum/full goals,
streaks that follow your schedule, and a pixel Bit Calendar. It installs on phones as an app (PWA).
Niche-first launch for CS students and junior developers; freemium with an optional Pro plan.
The long-term vision is a broader Atomic Habits–style growth platform.

## Current state
Everything below is implemented **and verified**. The app runs with no backend (guest mode, data in
localStorage). Accounts, cloud sync and payments are fully coded but **switched off until their env vars
are set**. While payments are off, everyone gets Pro features for free ("early access").

| Area | What exists |
| --- | --- |
| Languages | Java, Python, JavaScript, SQL (`src/content/languages.ts`; skills per language in `src/content/*-topics.ts`, combined in `topics.ts`). The active language is `profile.language`; the daily challenge, path, practice and review all use it. Progress in every language is kept. |
| Question banks | **288 original questions**: Java 127 (23 skills), Python 60 (10), JavaScript 54 (9), SQL 48 (8). Every skill has at least 5 questions, a full lesson (enforced by `src/content/bank.test.ts`). Files: `java-questions{,-2,-3}.ts`, `{python,js,sql}-questions{,-2}.ts`. |
| Question checks | Every code question is run for real by `npm run verify:questions`: Java on a JDK, Python on CPython, JavaScript on Node, SQL on PostgreSQL (PGlite). Authoring helpers generate the shown snippet from the verified program: `predict()`/`choice()` (Java, `java-helpers.ts`), `predictPy`, `predictJs`, `predictSql`, `choiceIn` (`helpers.ts`). Options are shuffled per attempt (`optionOrder`), so stored order doesn't matter. |
| Onboarding | Language, goal, level or topics, daily time, frequency, identity, optional Workout/Reading habits. Ends by launching the first challenge. |
| Daily challenge | 5 questions per local date in the active language (`daily:<language>:YYYY-MM-DD`), deterministic selection, one recent mistake resurfaced, write-once answers, resume after refresh, keyboard 1–4/Enter, explanations, question reports. One rewarded daily per date, whatever the language (XP dedupes by date). |
| Learning path | Practice shows units and skills in curriculum order per language. One-skill lessons (`startPractice({kind:"lesson"})`, ids `practice:lesson:<topic>:…`). Mastery = the latest answer to every question in the skill is correct; derived in `src/domain/path.ts`. Nothing is locked. |
| Practice | Language picker, "Custom mix" topic practice, mistake review, topic standings (evidence-based), history. |
| Habit engine | Min/full goals; daily, specific-weekday and N×/week schedules with history (edits apply from today); manual logging with undo; 7-day backfill; archive and delete. |
| Coding sessions & focus | Log outside work (minutes add up to the full goal). `/focus` timer is timestamp-based (survives refresh and sleep) and logs a session. |
| Progress | Bit Calendar (shape-coded min/full/missed, keyboard navigation, day detail), schedule-aware streaks, 28-day consistency, this week vs. last week, achievements, XP and levels, Insights (Pro: accuracy by language, weakest topics). All derived, never stored. |
| Plans / billing | Rules in `src/domain/plan.ts`. Free: daily habit, 1 language (switch once per 7 days), 3 practice sessions/day. Pro ($4.99/mo or $39.99/yr): all languages, unlimited practice, insights. Client: `src/sync/plan.ts`. Server: `src/server/billing.ts` + `src/app/api/billing/{checkout,portal,webhook}/route.server.ts` (Stripe; excluded from the static export). `entitlements` table with RLS, written only by the webhook. `/pricing` page, Plan card on Profile. Account deletion is refused while a subscription is still billing. **Test mode only.** |
| Accounts & sync | Supabase magic link, guest→account merge, conflict-safe background sync, pull on focus, sign out (clears device), delete account, feedback form, question reports to the cloud. |
| Database | `supabase/migrations/`: `user_state` (RLS, writes only via `save_state()` with optimistic concurrency), rate-limited `feedback`, `entitlements`, `delete_my_account()`. Tested with PGlite. |
| Mobile / PWA | `public/manifest.webmanifest`, icons (`node scripts/generate-icons.mjs`), `public/sw.js` (network-first pages, cache-first hashed assets, never cross-origin; production only). Install card on Profile. Bottom nav, safe-area padding, pinned answer bar, and a fade on code that's wider than the screen. |
| Pages | Landing (no invented claims), `/pricing`, `/privacy` and `/terms` (drafts with placeholders), light/dark, responsive with bottom nav on mobile and sidebar on desktop. |
| Tooling | Vitest, Playwright (desktop + mobile), GitHub Actions CI, static export (`build:static`) + `scripts/prepare-preview.mjs`. |

### Verification (December 2026)
- `npm run check`: typecheck, lint, 99 unit tests, production build. All pass.
- `npm run verify:questions`: 312 checks, all passing: 141 Java (JDK), 162 Python/JavaScript/SQL
  (CPython, Node, PGlite) and 9 PGlite tests of the migrations and RLS.
- `npm run build && npm run test:e2e`: 24 Playwright tests (desktop + mobile): core journey, persistence,
  no double XP, sessions, timer, achievements, legal pages, learning path, PWA files, languages and Pro gating.
- Exploratory pass with the Playwright MCP at 390px and desktop, light and dark: no console errors.

## Getting it running locally
```bash
npm install                      # Node 22+
npm run dev                      # http://localhost:3000
npm run check                    # before every commit
npx playwright install chromium  # once, then: npm run build && npm run test:e2e
                                 # (PW_CHANNEL=chrome uses installed Chrome; PW_EXECUTABLE_PATH points at any Chromium)
npm run verify:questions         # needs a JDK (17+) and python3 on PATH; Node and PGlite come with the repo
```
Env vars are documented in `.env.example`. Copy it to `.env.local`; never commit real keys.

## What needs the owner (not code)
1. **Supabase project** (free tier). Apply `supabase/migrations`, set Auth Site URL plus the redirect
   `https://<domain>/auth/callback` (and the localhost one), enable email magic links, and add custom SMTP before
   real users. Then set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` / Vercel.
2. **Vercel project + domain**, then approve the first deploy.
3. **Legal pages.** Fill the placeholders in `/privacy` and `/terms` ([owner name], [contact email], [jurisdiction],
   refund policy) and get a legal review, since the app takes payments.
4. **Stripe (test mode)**: README "Enabling payments" (products, prices, webhook, env vars, `NEXT_PUBLIC_BILLING_ENABLED=1`).
   Going live with real charges is the owner's call, after legal review.
5. **Name check**: domain and trademark for "BitByBit" before committing to the brand.
6. **Merge**: all of this work is on branch `ccr-f7b7be8a-8cccjg`; nothing is merged to `main` yet.
7. Optional: `NEXT_PUBLIC_SUPPORT_EMAIL` lets signed-out users send feedback by email.

## Suggested next steps (in order)
1. After Supabase exists: test sign-in, sync across two browsers, account deletion and Stripe test checkout
   end to end. Add a Playwright test against a local Supabase (`supabase start`) if Docker is available.
2. Deploy a private beta to Vercel (needs the owner's approval).
3. Privacy-conscious analytics for activation and D1/D7/D30 retention, disclosed on `/privacy`.
4. Tombstones in sync so deletions can't reappear after concurrent edits (`src/sync/merge.ts`).
5. Keep growing the banks: Java → 200, other languages → 80+, and a difficulty preference. Every code question
   needs checks; bump `version` when an answer changes.
6. Opt-in reminders through the PWA (never guilt-based). Bump `VERSION` in `public/sw.js` if caching changes.
7. Server-side check of the free practice limit before real revenue (today it's enforced in the browser).

## Key decisions (and why)
- **Pure domain layer** (`src/domain/`): every rule is `(state, ctx) => state` with explicit `today`/`now`, so it's testable and portable to a server.
- **Derived stats.** XP, streaks, consistency, mastery and achievements are computed from records, so rewards can't be duplicated or drift.
- **Completions by source** (manual / challenge / session), unique per habit-day-source. The effective level is the max.
- **LocalDate strings** for habit days (user's timezone via `Intl`, UTC math for arithmetic). This avoids DST bugs.
- **One daily reward per date** across languages, so switching language can't farm XP.
- **Early access**: with billing off, Pro is free for everyone, so beta users never hit a paywall that can't take payment.
- **Entitlements are server-written only** (Stripe webhook + service role); clients can only read their own row.
- **One JSON document per user** in the cloud (simple and cheap). Move to normalized tables when server analytics or validated rewards need them.
- **Local-first UI**: instant and offline. Sync runs in the background and is inert without env vars.
- **Next.js 16 with Cache Components** (read `node_modules/next/dist/docs/` for new APIs). The static export turns Cache Components off; route handlers are named `route.server.ts` so it skips them.
- **No AI calls for challenges, and no code execution in the app.** Questions are curated and verified offline.

## Known limitations
- Without Supabase, data lives in one browser; clearing site data erases it (Profile → Export works).
- Sync merges by record id, so a deletion can reappear if another device edited at the same time.
- Free-plan limits are enforced client-side.
- The timezone is fixed at setup (Profile offers a one-tap switch when the device differs).
- SQL questions run as one script, so a question can't demonstrate BEGIN/ROLLBACK (the rollback would undo the table setup too).
- The legal pages are unreviewed drafts.

## Map of the code
```
src/domain/       rules: types (Zod), schedule, completions, progress, challenge, path, plan, insights, xp, timer, achievements, state
src/content/      languages, topics, question banks + helpers, bank validation, verify tests (JDK / CPython / Node / PGlite)
src/storage/      versioned localStorage (parse/migrate/validate/backup)
src/store/        React binding (useSyncExternalStore), dispatch, change hooks for sync
src/sync/         merge, reconcile (pure, tested), engine (Supabase), plan/entitlement client
src/server/       Stripe billing (server only), entitlement mapping
src/features/     UI per screen: today, challenge, practice, focus, progress, profile, account, onboarding, billing, pwa, code
src/app/          routes: / (landing), /start, /today, /practice, /challenge, /focus, /progress, /profile, /pricing,
                  /privacy, /terms, /auth/callback, /api/billing/*
supabase/         migrations + PGlite tests
e2e/              Playwright journeys
docs/             PRODUCT_VISION, ROADMAP, BACKLOG, ARCHITECTURE, ORIGINAL_BRIEF
```
