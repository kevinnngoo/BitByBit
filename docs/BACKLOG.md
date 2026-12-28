# Backlog

Prioritized findings (P0–P3) live in `docs/audit/2026-12-10-production-readiness.md`; this list tracks the rest.

## Needs the owner
- [x] Create a Supabase project, apply `supabase/migrations`, set env vars
- [x] Vercel project; first deploy
- [x] Backups: daily encrypted dump plus a weekly restore drill (`docs/operations/backups.md`)
- [x] Confirm Supabase Auth "Allow new users to sign up" is off during the beta
- [ ] Own domain + custom SMTP before more testers (built-in email is rate limited)
- [ ] Operator name, contact email and governing law in `src/lib/legal.ts`; legal review
- [ ] Name/domain/trademark check for "BitByBit"

## Next up (code)
- [x] Privacy-conscious product analytics (beta telemetry), with disclosure
- [x] Tombstones in sync so deletions can't reappear after concurrent edits
- [ ] Server-validated rewards if leaderboards/social features ever exist
- [ ] Opt-in reminders (PWA), never guilt-based
- [x] Curriculum: level-aware selection, spaced review, beginner Python, JavaScript and SQL (`docs/CURRICULUM.md`)
- [ ] Curriculum: next batches toward the long-term targets; run `supabase/queries/learning.sql` every two weeks
- [ ] Owner: Stripe test-mode setup (README "Enabling payments"), then decide refund policy and go-live
- [ ] Server-side check of the free practice limit if abuse ever matters (today it's client-side)

## Ideas / later
- [x] Weekly recap ("you showed up 4 of 5 planned days")
- [x] Achievements (First Bit, First full week, Returned after a miss)
- [x] Micro-journal on completions (habit pages and journal, Dec 2026)
- [ ] Growth timeline; deeper programming analytics (project 2, Pro)
- [ ] Tombstone cleanup after all devices have synced (design spec §5.7)
- [x] PWA install + offline (manifest, icons, service worker)
- [ ] PWA reminders (opt-in, never guilt-based)
- [x] More languages: Python, SQL, JavaScript
- [ ] More languages: TypeScript, C#, C++, Go (ask users first)

## Known limitations
- Without an account, data lives in one browser; clearing site data erases it (Profile → Export / Import).
- Sync stores one JSON document per user (2 MB compressed cap; Profile warns from 1.2 MB). Per-record sync is planned for Project 2.
- A credit raise and an offline edit of the same entry on two devices can still race (rare; see the audit P3).
- Timezone is fixed at setup; Profile offers a one-tap switch when the device timezone differs.
- A question removed from the bank in the future would leave an unfinished attempt stuck (no removals yet).
