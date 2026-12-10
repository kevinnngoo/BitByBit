# Backlog

## Needs the owner
- [ ] Create a Supabase project, apply `supabase/migrations`, set env vars (see README)
- [ ] Supabase Auth: site URL + redirect URL `https://<domain>/auth/callback`; custom SMTP before real users (built-in email is rate limited)
- [ ] Vercel project + domain; approve first deploy
- [ ] Fill placeholders in /privacy and /terms; legal review
- [ ] Name/domain/trademark check for "BitByBit"

## Next up (code)
- [ ] Privacy-conscious product analytics (activation, D1/D7/D30), with disclosure
- [ ] Tombstones in sync so deletions can't reappear after concurrent edits
- [ ] Server-validated rewards if leaderboards/social features ever exist
- [ ] Opt-in reminders (PWA), never guilt-based
- [ ] Questions: Java 118 → 200; Python/JS/SQL to 50+ each; difficulty preference
- [ ] Owner: Stripe test-mode setup (README "Enabling payments"), then decide refund policy and go-live
- [ ] Server-side check of the free practice limit if abuse ever matters (today it's client-side)

## Ideas / later
- [ ] Difficulty preference and smarter selection weighting by topic standing
- [ ] Weekly recap ("you showed up 4 of 5 planned days")
- [ ] Achievements (First Bit, First full week, Returned after a miss)
- [x] Micro-journal on completions (habit pages and journal, Dec 2026)
- [ ] Growth timeline; deeper programming analytics (project 2, Pro)
- [ ] Tombstone cleanup after all devices have synced (design spec §5.7)
- [x] PWA install + offline (manifest, icons, service worker)
- [ ] PWA reminders (opt-in, never guilt-based)
- [x] More languages: Python, SQL, JavaScript
- [ ] More languages: TypeScript, C#, C++, Go (ask users first)

## Known limitations
- Without Supabase configured, data lives in one browser; clearing site data erases it (export exists).
- Sync merges by record; a deletion can reappear if another device edited at the same time.
- Sync stores one JSON document per user (fine to ~thousands of days of activity; 2 MB cap).
- Timezone is fixed at setup; Profile offers a one-tap switch when the device timezone differs.
- A question removed from the bank in the future would leave an unfinished attempt stuck (no removals yet).
