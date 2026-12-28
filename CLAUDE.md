# BitByBit: project instructions

Start with `HANDOFF.md` for current state and next steps. The original brief is in `docs/ORIGINAL_BRIEF.md`.

@AGENTS.md

## Mission
A daily learning habit app for developers: "Become a better developer, five minutes at a time."
Niche-first launch: aspiring/junior developers and CS students practicing Java, Python, JavaScript or SQL. Long-term: a broader
Atomic Habits–inspired growth platform. Every feature must help people stay consistent.

## Current priorities (in order)
Production is live (invite-only beta). The owner's sequence, from `docs/audit/2026-12-10-production-readiness.md`:
1. Production web stability (the audit's P0/P1 items).
2. An excellent mobile PWA on Android and iOS.
3. Deeper programming learning (Project 2): mastery, spaced review, coding practice. Keep the 5-minute daily.
4. Private beta validation.
5. Public launch and monetization. Live payments and public sign-up need the owner's explicit approval.
6. Native app stores, only if justified.
See `docs/ROADMAP.md` and `docs/BACKLOG.md`.

## Stack
Next.js 16 App Router (Cache Components on) · React 19 · TypeScript strict · Tailwind v4 · Zod 4 ·
Vitest + Testing Library · Playwright · lucide-react · self-hosted fonts via @fontsource.
Next 16 differs from older versions: read `node_modules/next/dist/docs/` before using new APIs.

## Commands
- `npm run dev`: dev server
- `npm run check`: typecheck + lint + unit tests + production build (run before every commit)
- `npm test`: unit tests (Vitest)
- `npm run verify:questions`: JDK checks for every question + PGlite tests of the SQL migration/RLS
- `npm run build:static`: fully static build in `out/` (no Cache Components)
- `npm run build && npm run test:e2e`: Playwright (set `PW_CHANNEL=chrome` to use installed Chrome)

## Architecture rules
- Business logic lives in `src/domain/` as **pure functions** taking explicit `today`/`now`. No React, no storage.
- `src/storage/` is the persistence boundary; `src/store/` wires it to React. UI never touches localStorage directly.
- UI is in `src/features/<feature>/`; shared primitives in `src/components/`.
- Statistics (XP, streaks, consistency) are **derived**, never stored, so they can't drift or be double-awarded.
- Dates: habit days are `LocalDate` strings ("YYYY-MM-DD") in the user's timezone. Never derive them by truncating UTC.
- Colors/spacing come from tokens in `src/app/globals.css`. Don't hardcode hex values in components.

## Business rules (tested; don't break)
- One completion per (habit, date, source); effective level = max across sources (manual/challenge/session).
- Minimum → full upgrades in place. Undo removes only the manual record.
- One daily challenge per local date, in the active language (`daily:<language>:YYYY-MM-DD`). Switching language
  never opens a second rewarded daily for the same date (XP dedupes daily rewards by date). Answers are write-once.
- XP: daily 20 + 2/correct; habit min 10 / full 15 per habit-day; practice 5, max 2/day.
- Streaks follow the schedule: unscheduled days are skipped, today never breaks a streak, weekly targets count weeks.
- Consistency caps weekly-target credit and never penalizes today/the current week.
- Schedule edits take effect today; history keeps the old schedule (`scheduleHistory`).
- Backfill allowed up to 7 days; no future logging.
- Plans (`src/domain/plan.ts`): the daily habit is always free. Free = 1 active language (switch once per 7 days) and
  3 practice sessions/day; Pro = all languages, unlimited practice, insights. While `NEXT_PUBLIC_BILLING_ENABLED`
  is off, everyone gets Pro features ("early access"). Entitlements are written only by the Stripe webhook.
- Never sell streak protection or other pressure mechanics.

## Content rules
- Questions are original. Never copy course/platform question banks.
- Code questions need `checks` that pass `npm run verify:questions` (JDK, python3, Node, PGlite). Bump `version` when an answer changes.
- Use the helpers (`predict`, `predictPy`, `predictJs`, `predictSql`, `choiceIn`) so the shown code is the verified code. For fill-in
  questions use `fillPy`, `fillJs`, `fillSql`: they run every option and fail if a wrong one works.
- Follow the writing rules in `docs/CURRICULUM.md`: rule, how it applies here, why the tempting wrong answer is wrong.
- No live AI calls for daily challenges.

## Security & privacy
- No secrets in git; use `.env.local` (see `.env.example`). Never expose service-role keys to the browser.
- When a backend exists: RLS on every user table, verify the user server-side, never trust client user IDs.
- Don't send journal/session notes or code to third parties without disclosure and consent.

## Out of scope for the initial launch
Arbitrary code execution, full curriculum, social features, native apps, fitness tracker, reading library,
live AI features. Ask before: paid services, live payments (switching Stripe to live keys), production deploys,
price changes, destructive data/Git ops.

## Tone
No shame-based copy, no manipulative streak mechanics, no invented testimonials or user counts.
