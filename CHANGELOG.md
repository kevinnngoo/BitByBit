# Changelog

## Unreleased
- Question banks grown from 200 to 288 original questions, all checked on real runtimes: Python 31 → 60,
  JavaScript 27 → 54, SQL 24 → 48, Java 118 → 127. Every skill in every language now has at least a full
  five-question lesson (Python, JavaScript and SQL skills have six), enforced by the bank tests.
- New topics covered include float precision, `or` defaults, `zip`, `@property`, `try`/`else`, hoisting,
  `slice` vs `splice`, `Promise.race`, `this` in arrow functions, `BETWEEN`, `DISTINCT`, NULL ordering,
  `COUNT` after `LEFT JOIN`, accidental cross joins, `RETURNING`, wildcard generics and `ArrayDeque` stacks.
- HANDOFF updated with the new question counts, verification numbers and Supabase advisor notes.
- Code snippets wider than the screen now fade at the hidden edge, so it's clear you can scroll to see the
  rest of the line (81 of 200 questions have a line too wide for a 390px phone). Screen readers hear the same hint.

## 0.4.0: More languages and BitByBit Pro
- New languages, each with its own learning path, daily challenge and topics: Python (31 questions, 10 skills),
  JavaScript (27, 9 skills) and SQL (24, 8 skills). Every code question is run for real by `npm run verify:questions`
  (CPython, Node.js, PostgreSQL via PGlite). SQL questions show their tables above the query.
- Onboarding asks which language; Practice has a language picker. Progress in every language is kept.
- One rewarded daily challenge per date regardless of language (XP dedupes by date). State version 2 (no-op migration).
- Syntax highlighting for Python, JavaScript and SQL.
- BitByBit Pro ($4.99/month or $39.99/year): every language with free switching, unlimited practice, and insights
  (accuracy by language, weakest topics). Free keeps the daily habit, one language (switch weekly) and 3 practice sessions/day.
- `/pricing` page; Plan card on Profile with Manage billing; checkout/portal/webhook routes (`route.server.ts`,
  excluded from the static export); `entitlements` table with RLS (read-own, never write); account deletion is
  refused while a subscription is still billing. All inert until Stripe env vars are set; until then Pro is free ("early access").
- Privacy policy and terms updated for payments; `.env.example` added.

## 0.3.0: Learning path and mobile app
- Learning path on Practice: the 23 Java topics laid out as 4 units of skills, in curriculum order. Tap a skill for a
  one-topic lesson (unseen questions first, then misses). A skill is mastered when your latest answer to every one of its
  questions is correct. Derived from answer history, nothing new stored, nothing locked.
- Lesson summary shows skill progress with "Keep going" / "Back to path". Lessons earn practice XP under the existing cap.
- Installable on phones (PWA): web manifest, home-screen icons (`scripts/generate-icons.mjs`), Apple web-app meta,
  and a service worker so the app opens offline after the first visit. Profile explains how to install (iOS and Android).
- Mobile: the Check/Continue bar is pinned to the bottom of the screen during questions; safe-area insets for notched phones.
- `PW_EXECUTABLE_PATH` lets Playwright use a specific Chromium binary.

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
