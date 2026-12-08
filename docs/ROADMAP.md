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
Since then: Python, JavaScript and SQL tracks, learning path, 288 verified questions (5+ per skill).
Later: smarter spaced repetition, difficulty preferences, more questions per skill.

## 🚧 Phase 4: Production foundation
Done (code): Supabase schema + RLS (tested), magic-link auth, guest→account sync, account deletion,
feedback, privacy/terms drafts, CI workflow, static build.
Needs the owner: create Supabase + Vercel projects, set env vars, apply migration, configure auth
email/redirect URLs, legal review, name/domain check, then a private beta deploy.

## 💤 Phase 5: Validation
Private beta with CS grads/devs, privacy-conscious analytics (activation, D1/D7/D30 retention).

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
