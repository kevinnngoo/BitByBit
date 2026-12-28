# Roadmap

Status legend: ✅ done · 🚧 in progress · ⏳ next · 💤 later

## ✅ Phase 0: Foundation
Next.js 16 + TS strict + Tailwind v4, design tokens (light/dark), logo, Vitest, Playwright, docs.

## ✅ Phase 1: Working vertical slice (local, guest mode)
Onboarding → daily 5-question Java challenge → feedback/explanations → XP → coding minimum →
Bit Calendar → persists across refresh. 52 original questions (48 machine-verified on a JDK).

## ✅ Phase 2: Core habit engine (mostly done early)
Create/edit/archive/delete habits; daily, specific-weekday, and N×/week schedules with history;
min/full goals; manual logging with undo and 7-day backfill; schedule-aware streaks; consistency;
Progress screen with filters and day detail.

## ✅ Phase 3: Expanded coding experience
Topic practice, mistake review, light spaced repetition, topic standings, session logging,
focus timer, 118 verified questions, achievements, weekly recap.
Done since: spaced review and level-aware selection, 349 questions (`docs/CURRICULUM.md`).

## ✅ Phase 4: Production foundation
Supabase schema + RLS (tested), magic-link auth (invite-only), guest→account sync, account deletion,
feedback, privacy/terms drafts, CI, static build. Live on Vercel + Supabase since Dec 2026, with beta
telemetry, habit pages, the journal and sync v3 (tombstones).

## 🚧 Phase 4.5: Production readiness (Dec 2026 audit)
The owner's order: web stability → mobile PWA → Project 2 → private beta → launch and payments → native
apps if justified. Findings, priorities and decisions needed: `docs/audit/2026-12-10-production-readiness.md`.

## 💤 Phase 5: Validation
Private beta with CS grads/devs; telemetry is live (activation, D1/week-2/month-2 returns).

## 🚧 Phase 6: Monetization
Built (test mode): Pro plan, Stripe Checkout + customer portal + webhook, server-written entitlements with RLS,
pricing page, free-plan limits that never touch the daily habit. Needs the owner: Stripe account and prices,
refund policy, legal review, and an explicit decision to go live.

## ✅ Phase 3.6: More languages
Python, JavaScript and SQL paths with verified question banks.

## 💤 Later
Fitness/Reading tracks, AI quizzes from notes, accountability partners, push reminders.

## ✅ Phase 3.5: Learning path + mobile app
Duolingo-style path of units and skills on Practice (derived mastery, one-topic lessons); installable PWA with
offline support; thumb-reachable answer bar on phones.
