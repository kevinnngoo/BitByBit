# BitByBit production-readiness audit (2026-12-10)

Scope: main at `91d7ff4` (PR #8). This audit keeps the current architecture: Next.js 16 on Vercel,
Supabase, and local-first state with one JSON document per user. Production was inspected read-only;
no account data was changed.

**Status (branch `fix/phase1-stability`)**
- Fixed: P0-1 (account isolation, with set-aside data returned to its owner), P1-1 (error screen, and recovery when a deploy removes code an open tab needs), P1-4 (import), P1-5 (size warning and limit message), P2-8 (docs).
- Partly fixed: P2-5. Anti-framing and baseline headers are in place; a script CSP is still open.
- Waiting on owner decisions: P0-2 and P1-6 through P1-9. Guides: `docs/operations/backups.md`, `launch-setup.md`, `deploy-checklist.md`.

**Priorities**
- **P0:** risk of data loss, a data leak or a security hole for people using the app today. Fix before inviting more testers.
- **P1:** must be fixed before public launch, or before the phase it belongs to (for example, mobile).
- **P2:** important quality work; do it during the beta.
- **P3:** polish or later.

**Effort**
- **S:** half a day or less.
- **M:** 1–2 days.
- **L:** 3–5 days.

## 1. Implemented vs. tested in production

| Area | Implemented | Verified on production |
| --- | --- | --- |
| Deploys, noindex, routes | ✅ | ✅ after every merge. `X-Robots-Tag: noindex`, and the main routes return 200 |
| Invite-only magic-link sign-in | ✅ | ⚠️ Only the owner's invite, on desktop. Never on a phone or as an installed PWA |
| Cloud sync (v2) | ✅ | ⚠️ One account and one device: the saved state is at revision 11 |
| Journal / sync v3, tombstones | ✅ (PR #7, #8) | ❌ No v3 document exists yet; the owner hasn't opened the app since the deploy. Covered by PGlite tests and a replay of a copy of the real account |
| `save_state` version guard | ✅ | ✅ The function is deployed, and grants were checked (authenticated only) |
| Account deletion | ✅ | ❌ Never run in production |
| Feedback form | ✅ | ❌ 0 rows |
| Telemetry (`metric_daily`) | ✅ | ✅ 20 events across 5 event types |
| Error reporting (`client_errors`) | ✅ | ❌ 0 rows. Unknown whether it works in production or nothing has failed yet |
| Stripe checkout, portal, webhook | ✅ test mode | ❌ Not configured on Vercel. Never run, even in test mode |
| PWA install, offline | ✅ | ❌ Never installed on a real Android or iOS device. Offline was only checked on a local production build |
| Accessibility (axe) | ✅ Dec audit | ⚠️ That audit predates the habit pages and journal dialogs |
| Backups, restore | ❌ | ❌ Supabase is on the **Free** plan |

## 2. Findings

### P0: fix before more testers

**P0-1: On a shared browser, one person's data can be merged into another person's account.** *(Effort M)*
- Files:
  - `src/sync/engine.ts:155-164`: `signedIn` reconciles whenever the user changes.
  - `src/sync/engine.ts:77-81`: `revisionFor` returns 0 for a different user.
  - `src/sync/engine.ts:171-175`: `signedOut` keeps the local data.
- Reproduce:
  1. Person A signs in on a browser.
  2. A's session ends without pressing "Sign out" (signed out in another tab, refresh token revoked or expired, or "sign out everywhere").
  3. A's habits, journal and answers stay in `localStorage`.
  4. Person B signs in on the same browser. `revisionFor(B)` is 0, so `reconcile` merges A's local data into B's cloud copy.
- Guest→account merging is intended. Merging *another account's* data is not.
- Fix:
  - Store the owner's user id with the local state.
  - On sign-in as a different user, never merge. Offer "Keep this device's data as guest data" or "Discard", and default to loading B's cloud copy.
  - On an unexpected `SIGNED_OUT`, keep the local data but lock it to A.
  - Add tests for both paths.

**P0-2: There are no backups, and the database can pause.** *(Effort S to decide, M to script)*
- On the Supabase Free plan there are no downloadable backups and no point-in-time recovery, and the project pauses after a week with no activity.
- `user_state` is the only cloud copy of each user's progress. The devices are the only other copies.
- Fix, either:
  - Supabase Pro ($25/month; daily backups and no pausing; needs your approval), or
  - a scheduled `pg_dump` of `public` to private storage (needs a secret and a storage location; also your call).
- Either way, write a tested restore runbook.
- Until then, the app's "Export data" is the only user-side backup, and there is no import (see P1-4).

### P1: before public launch, or before its phase

1. **No app-level error screen.** *(Effort S)*
   - There is no `src/app/error.tsx` or `src/app/global-error.tsx`.
   - Any render exception, or a `ChunkLoadError` when an old tab loads code after a deploy (Vercel Hobby has no skew protection), shows Next's blank "Application error" page with no way forward.
   - Reproduce: throw inside any client view, or delete a chunk from `.next/static` and navigate.
   - Fix:
     - A friendly error screen with "Reload" and "Export my data".
     - One automatic reload on `ChunkLoadError`.
     - Report the error through `report_client_error`.
2. **Magic links probably fail in an installed iOS PWA.** *(Effort M; test on a real device first)*
   - `src/sync/supabase.ts:18` uses the PKCE flow; `engine.ts:206-210` sends links.
   - On iOS, a Home Screen app and Safari have separate storage, so the PKCE verifier saved in the PWA isn't in Safari when the email link opens there. Sign-in then fails, or signs in Safari instead of the app.
   - Some Android mail apps open links in a different browser, with the same effect.
   - Fix:
     - Add a 6-digit code option: the email template includes `{{ .Token }}`, and the app calls `verifyOtp`.
     - Keep the link for the desktop browser.
3. **Guest data on iOS Safari can be wiped after 7 days without a visit.** *(Effort S)*
   - Safari's tracking prevention clears script-writable storage for sites that aren't installed, which matters for a local-first app.
   - Fix:
     - Call `navigator.storage.persist()`.
     - After the first week, show a gentle "Install or sign in to keep your progress" nudge on iOS when not signed in and not installed.
4. **Export without import.** *(Effort S)*
   - `src/features/profile/profile-view.tsx:51` exports JSON, but nothing can restore it. The backlog's "export exists" gives a false sense of recovery.
   - Fix: Profile → "Import a backup".
     - Parse with `parseStoredState`, which migrates old versions.
     - Merge with `mergeStates`, so nothing is lost.
     - Confirm before importing.
5. **The 2 MB state limit fails silently, and the journal will keep growing.** *(Effort S for the warning; L for structural work)*
   - `supabase/migrations/20261127000000_init.sql:20` caps `pg_column_size(state)` (compressed) below 2 MB. When it's exceeded, `save_state` raises a check violation, and the engine shows the generic "Couldn't sync right now" forever (`src/sync/reconcile.ts:36-40`).
   - Estimate for a heavy user, uncompressed JSON per year:
     - About 1,100 journal entries at ~350 B: ~0.4 MB.
     - About 365 daily attempts at ~800 B: ~0.3 MB.
     - Practice attempts at ~0.8 KB each.
     - Tombstones, which are never cleaned.
   - Total is about 1 MB/year uncompressed. Postgres compression gives roughly 3–5× headroom: years, not months.
   - But every push uploads the whole document, which costs mobile data, and `localStorage` caps at about 5 MB per site.
   - Fix now:
     - Measure the serialized size on push and warn at 60%.
     - Map the check violation to "Your data is too large to sync; export a copy".
   - Fix later, Project 2 era:
     - Move `entries` and `attempts` to per-record tables (`user_records(user_id, kind, key, rev, deleted, body)`) using the same version order, so sync sends only changes.
     - Build tombstone compaction (spec §5.7).
6. **Public sign-up isn't enforced by the app.** *(Effort S; a dashboard check)*
   - `NEXT_PUBLIC_SIGNUPS_OPEN` / `shouldCreateUser` (`engine.ts:209-215`) is only a client hint.
   - The real control is Supabase Auth → "Allow new users to sign up". Confirm it's **off**, since the anon key is public.
7. **Email delivery. This blocks the private beta.** Supabase's built-in email delivers only to members of your Supabase organization, so testers can't receive sign-in links or invites until custom SMTP is set up. See `docs/operations/launch-setup.md`.
   - Supabase's built-in email sends only a few messages an hour, and from a shared sender.
   - Before public registration: a custom SMTP sender (for example Resend) on your own domain, with SPF, DKIM and DMARC, and branded templates that include the 6-digit code.
   - Needs a domain: a paid service, so your decision.
8. **Legal pages still have placeholders.**
   - `src/app/privacy/page.tsx:92` has `[contact email]`.
   - `src/app/terms/page.tsx:10,28,70` have `[owner name]`, the refund policy and `[jurisdiction]`.
   - They also need a legal review, and a privacy line about Supabase/Vercel as processors and where data is stored (us-east-2).
9. **Hosting terms.**
   - Vercel Hobby is for non-commercial use, so move to Vercel Pro before taking payments.
   - Supabase Pro is needed for backups (P0-2).
   - Both are paid; your approval is needed.
10. **iOS zooms into inputs.** *(Effort S)*
    - `src/components/ui/primitives.tsx:63-64`: inputs use 15px text, and iOS Safari zooms the page when an input under 16px gets focus. This affects the journal, session and sign-in forms.
    - Fix: `text-base` (16px) on small screens.

### P2: during the beta

1. **Service worker.** *(Effort S)* In `public/sw.js`:
   - `/habit` and `/sign-in` aren't precached (line 10).
   - The asset cache is never pruned, so old hashed chunks pile up on devices across deploys.
   - `/auth/*` and `/api/*` aren't explicitly excluded. They're harmless today (the cache is keyed by path only, and the APIs are POST), but should be excluded to be safe.
   - There is no "A new version is ready" prompt.
   - Fix: precache the missing routes, cap and prune `ASSETS`, add explicit excludes, and update when the app is visible again.
2. **Touch targets below 44 px.** *(Effort M)*
   - Examples: `Button size="sm"` is 32 px, the Min/Full and range toggles are 36–40 px, and the journal rows and "Add details" link are small.
   - WCAG AA (24 px) is met; Apple's and Google's guidance (44 pt / 48 dp) isn't.
3. **Unfinished challenges get stuck if a question is removed.** *(Effort S)*
   - `src/features/challenge/challenge-runner.tsx:73,115` shows the summary when a question is missing, but the attempt never completes, so the daily never credits.
   - Fix: complete the attempt with the remaining questions, and count the missing one as skipped (not wrong).
4. **Duplicate checkout.** *(Effort S)*
   - `src/server/billing.ts:76-96` only refuses when the plan is already Pro. Two quick clicks, or two tabs, can create two subscriptions.
   - Fix: pass an idempotency key per user and minute, or reuse an open Checkout Session.
5. **Security headers.** *(Effort S)*
   - There's no Content-Security-Policy or `frame-ancestors`, so the app can be framed.
   - Fix: add CSP and `frame-ancestors 'none'` in `next.config.ts` headers, allowing Supabase and Stripe.
6. **Monitoring.** *(Effort S)*
   - Error reporting shows 0 rows: check it with a forced test error in production.
   - Add a weekly check from `supabase/queries/beta-metrics.sql`.
   - Optional: an uptime ping (a third-party service, your call).
7. **Accessibility of the new screens.** *(Effort S)* Run axe on `/habit`, the entry and session dialogs, and the range toggle, in light/dark and at 375/1440 px.
8. **Docs are out of date.** *(Effort S)*
   - `HANDOFF.md:21,41-44,77` cites 118 Java questions, 142 unit tests, 224 checks and 28 e2e tests. Today it's 214, 240 and 32.
   - `CLAUDE.md:12-15`: priority 1, "owner setup", is done.
   - `docs/ROADMAP.md`: Phase 4 is done, and Phase 5 is in progress.
   - `docs/BACKLOG.md` lists as open things that are done:
     - Supabase/Vercel setup and deploy
     - analytics (beta telemetry)
     - tombstones
     - achievements
     - weekly recap
   - Its "Known limitations" says deletions can reappear, which is no longer true.

### P3: later

- **`CONTENT_VERSION` follows the Java bank only.** `src/content/bank.ts:18`: Python/JS/SQL attempts and reports are stamped with the Java version. Use one version per language. *(Effort S)*
- **Free-plan limits are enforced in the browser** (`src/domain/plan.ts`), so devtools can bypass them. That's acceptable while all content ships to the browser anyway. Revisit if paid content becomes server-only. *(Effort L, if ever)*
- **The telemetry RPCs accept anonymous calls.** This is the advisor WARN; it's intended. Counters can be inflated, but are capped at 100k a day. *(Effort S if tightened)*
- **One rare concurrent-edit case remains:** a credit raise and an offline edit of the same entry on another device. *(Effort L)*
- **Tombstones are never cleaned** (spec §5.7). *(Effort M)*
- **Account deletion leaves the Stripe customer in place.** *(Effort S)*
- **All four question banks are bundled up front.** The largest chunk is about 80 KB gzipped, which is fine. Load banks per language later. *(Effort M)*
- **`e2e/new-features.spec.ts:44` assumes accounts are switched off.** Make it skip when Supabase env vars are present. *(Effort S)*

### What's sound

- RLS is enabled on every table.
- `user_state` is written only through `save_state`: `security definer`, `search_path=''`, `auth.uid()` checks and optimistic concurrency.
- Entitlements are readable only by their owner and writable only by the service role.
- The webhook verifies signatures and re-reads subscriptions from Stripe.
- The service-role key is used server-side only.
- `delete_my_account` blocks deletion while a subscription is active.
- Sync is a deterministic join with final tombstones, property-tested and replayed against a copy of the real account.
- The v2→v3 migration and the downgrade guard are tested.
- Telemetry stores no user ids or free text.

## 3. Updated roadmap

**1. Production web stability** (about 1 week of work, plus your decisions)
- P0-1: account isolation on shared browsers.
- P0-2: a backups decision and a restore runbook.
- P1-1: error screen and chunk-reload recovery.
- P1-4: import.
- P1-5: size warning.
- P1-6: confirm sign-ups are off.
- P2: monitoring check, docs refresh, security headers.
- Then run the manual regression checklist (`docs/testing/journal-release-regression.md`).

**2. Excellent mobile PWA** (about 1 week)
- Test on a real Android phone (your Galaxy S26 Ultra) and an iPhone.
- P1-2: 6-digit sign-in code.
- P1-3: persistent storage and the iOS nudge.
- P1-10: 16px inputs.
- P2: touch targets, service worker updates and pruning.
- Installed-app offline test, keyboard and safe-area pass, opt-in reminders (never guilt-based).

**3. Deeper programming learning (Project 2)**: see §4.

**4. Private beta validation**
- 10–30 invited developers.
- Custom SMTP on your own domain.
- Weekly metrics: activation, D1/D7/D30.
- Feedback loop.
- Measure whether mastery actually improves.

**5. Public launch and monetization**
- Legal review, hosting plans (Vercel Pro, Supabase Pro), public sign-up and email.
- Stripe test → live only with your explicit approval.
- Pricing tied to Project 2 analytics.

**6. Native app stores, if justified**
- Android first, as a Trusted Web Activity ($25 Play fee; 12 testers for 14 days; Play Billing for in-app Pro).
- iOS only if the PWA limits measurably hurt retention.

## 4. Project 2: deeper programming progress (design for review, not built)

**Goal:** show real, measurable improvement in programming ability, beyond XP and streaks, while the daily
habit stays a five-minute, five-question session.

**Principles**
- Mastery is *derived* from answers, like XP, so it can't drift.
- Learning comes before rewards.
- No live AI and no arbitrary code execution (CLAUDE.md).
- Core learning stays free; deeper analytics can be Pro.

**Priorities, in order**

1. **Evidence-based mastery per skill.**
   - Replace the four-step standing with a per-topic mastery estimate, from 0–100%:
     - weighted by recency and question difficulty;
     - counting first-try accuracy on *unseen* questions most;
     - decaying slowly without practice.
   - Show improvement as a trend ("Loops 40% → 78% in 3 weeks") and *retention*: accuracy when a topic returns after 7 or 30 days.
   - Pure function over `attempts`. No new storage.
2. **Spaced review inside the daily five.**
   - The daily challenge mixes about 3 new questions with about 2 *due* ones (Leitner boxes from past answers).
   - Still five questions and five minutes.
   - Measured by retention and by mistakes becoming correct.
3. **Independent coding practice without running code.** New question types that the existing JDK/Python/Node/PGlite checks can verify offline:
   - **Parsons problems**: put lines in order.
   - **Fill in the blank** with a checked token.
   - **Find the bug**: choose the faulty line.
   - **Write the output**: free-text, checked exactly.

   These are well-studied ways to build code-writing skill. Optional, and a decision for you: a sandboxed in-browser runner for JavaScript only (Web Worker, no network), for small "make the tests pass" katas.
4. **Structured learning path.**
   - Units with stated objectives and a short optional checkpoint (10 questions) that measures mastery before and after.
   - Suggests the next unit and never locks anything, as today.
5. **Programming journal that connects to skills.**
   - Coding sessions can be tagged with the topics practised.
   - An optional one-line reflection: "What did you learn? What blocked you?"
   - The habit page shows practice time next to mastery change.
6. **Programming dashboard** (Pro candidate):
   - mastery over time
   - retention
   - weakest topics with a one-tap review
   - time by language and project
   - weekly "what improved"

**Decisions for you**
- (a) Is a JavaScript-only in-browser runner acceptable, or should we stay strictly execution-free?
- (b) Which parts are Pro? Suggestion: priorities 1–5 free, and the dashboard plus long-range history Pro.
- (c) The question-bank growth target for the new question types.

## 5. Decisions needed from you

1. Backups: Supabase Pro ($25/month), or a scripted dump (where should it be stored?).
2. Your own domain for email, plus custom SMTP (Resend or similar).
3. When to move to Vercel Pro (required before payments).
4. Your owner name, contact email, jurisdiction and refund policy for the legal pages, and who reviews them.
5. The Project 2 decisions (a)–(c) above.
