# Backlog

## Next up
- [ ] Supabase project + schema migration mirroring `src/domain/types.ts` (needs owner approval)
- [ ] Auth (magic link) and guest→account import of localStorage state
- [ ] Feedback/question reports sent to a server (currently stored on-device only)
- [ ] Focus timer (start/pause/resume/cancel; survives refresh via start timestamp)
- [ ] Questions: 52 → 100 (priority topics: collections, OOP, exceptions, interview fundamentals)
- [ ] Privacy policy + terms drafts (flag for legal review)
- [ ] Name/domain/trademark check for "BitByBit" before commercial branding

## Ideas / later
- [ ] Difficulty preference and smarter selection weighting by topic standing
- [ ] Weekly recap ("you showed up 4 of 5 planned days")
- [ ] Achievements (First Bit, First full week, Returned after a miss)
- [ ] Micro-journal on completions; growth timeline
- [ ] PWA install + reminders (opt-in, never guilt-based)
- [ ] More languages: Python, SQL, JavaScript

## Known limitations
- Guest mode only: data lives in one browser; clearing site data erases it (export exists).
- Timezone is fixed at setup; Profile offers a one-tap switch when the device timezone differs.
- A question removed from the bank in the future would leave an unfinished attempt stuck (no removals yet).
