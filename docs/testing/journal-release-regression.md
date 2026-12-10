# Journal release (PR #7): post-deployment regression

Goal: confirm the habit journal release kept existing progress intact and that journal entries sync
safely between devices, without changing or deleting real progress during testing.

## 1. Automated (no real account touched)

| Command | What it proves |
| --- | --- |
| `npx vitest run --config vitest.verify.config.mts supabase/tests/journal-release.verify.test.ts` | End-to-end sync scenarios against the real migrations and `save_state()` in an in-process Postgres. Each "device" runs the app's own sync code. |
| `npx vitest run` | Domain rules: credit window, edits, deletes, Min/Full, merge properties, v2→v3 migration. |
| `npm run build && npx playwright test e2e/journal.spec.ts` | The journal UI on desktop and mobile (guest mode). |

Scenarios in `journal-release.verify.test.ts`:

- **Upgrade:** a v2 cloud copy is migrated on first sync. XP, answers and calendar levels are unchanged, and the server copy becomes version 3.
- **Upgrade, data already on the device:** a device that had the data locally merges with the cloud copy without double XP.
- **Old tab:** a tab still running the old app can't overwrite the upgraded copy; the server refuses it.
- **Several entries a day:** entries logged on two devices sync both ways and add up toward the goal.
- **The owner's scenario:** the PC logs at 9am, the phone edits five times offline, the PC deletes at 1pm, and the phone reconnects. The entry stays deleted on both devices, including after later syncs.
- **Clock skew:** a phone whose clock is 3 days fast still can't bring a deleted entry back.
- **Old entries:** editing a month-old entry never raises credit or XP on either device.
- **Min/Full independence:** a quick Min, a note on another device, undoing Min and re-logging Full all work across devices.
- **Habit deleted during an offline add:** deleting a habit on one device while the other adds an entry to it leaves neither the habit nor the entry behind.
- **Coding sessions:** an offline edit loses to a delete, and the coding day follows.
- **Three devices:** three devices adding, editing and deleting end up with identical data.
- **Your account (optional, local only):** set `BITBYBIT_SNAPSHOT=<path>` to replay a copy of a real v2 account. Keep that copy outside the repo.

### Results (2026-12-10)

- **A copy of the production account** (v2, revision 11), taken read-only, gives identical results under
  the old code (commit 68b5181) and after the v3 migration, evaluated on 12-10, 12-11, 12-16 and 12-20:
  - 34 XP (24 from the challenge, 10 from habits), level 1.
  - The same streaks, consistency and calendar levels for all three habits.
  - The same Java skill standings (strings, input, conditionals).
- **The real-account scenario** (`BITBYBIT_SNAPSHOT`) passes.
- **Bug found and fixed:** entries or coding sessions logged on two devices on the same day didn't add up
  after syncing. For example, 12 pages plus 8 pages stayed at Min instead of Full.
  - Fix: `settleCredit` now runs after every sync merge.
  - It only raises credit, and only inside the 7-day window.
  - Days that are already older than a week when they first sync keep the credit each device gave them.
- **Mutation check:** removing deletion finality from `compareVersions` makes the owner's scenario fail, so
  the test guards that rule.

## 2. Your real account: read-only checks

Do these signed in on your computer. They only open pages; nothing is logged.

1. Open https://bitbybit-fawn.vercel.app/today and wait for "Synced".
   - [ ] The level card shows **Level 1, 34 XP**.
   - [ ] Today shows Coding, Workout and Reading.
2. Open **Progress**.
   - [ ] Dec 9 shows a filled bit. Selecting it lists Coding as done.
3. Open **Skill map**.
   - [ ] Strings, Input and Conditionals show as "learning", as before.
4. Click **Coding** in the sidebar.
   - [ ] The habit page opens.
   - [ ] The journal shows Dec 9 with the daily challenge (Java, 2 of 5).
   - [ ] Switching 7 days / 30 days / 90 days / Year / All time never shows an error.
5. Click **Reading** and **Workout**.
   - [ ] Each page opens with an empty journal and no errors.
6. Tell Claude when this is done.
   - [ ] Claude confirms the cloud copy is now version 3 with the same progress (a read-only query).

## 3. Destructive journal checks: guest window, not your account

Open a **private/incognito window** (it has its own empty storage and isn't signed in), go to `/start`,
onboard with Reading and Workout, then:

- [ ] **Several entries a day.** Add two Reading entries for today: 12 pages, then 8 pages. Today shows Full.
- [ ] **Historical edit.** Add an entry dated a month ago with 30 pages.
  - It appears in the journal marked "Journal only".
  - XP doesn't change.
  - Editing it to 50 pages still doesn't change XP.
- [ ] **Move into the window.** Edit that old entry's date to today. Today now earns credit; the old date still doesn't. In a fresh guest profile the habit starts today, so earlier dates never earn credit.
- [ ] **Delete.** Delete one of today's entries; Today shows the remaining level. Delete the last one; the day's credit goes away.
- [ ] **Min/Full independence.**
  - Tap Min on Workout, then "Add a note?", then save a note.
  - Tap Min again to undo: the note stays and the day is empty.
  - Tap Full: Full is back and the note is still there.
- [ ] **Out of range.** Try 150000 pages. Save is disabled with a message.

Close the private window afterwards; its data disappears.

## 4. Cross-device and offline: a separate test account

Your real account is not used here. Accounts are invite-only, so:

1. In Supabase (Authentication → Users → Invite user), invite a second address you control, such as a
   plus-address of your usual email.
2. Sign in with it on your **computer** and on your **phone**. Use a private window on the computer if you
   don't want to sign out of your real account.
3. Run these:
   - [ ] **Two-device day.** Computer: Reading 12 pages. Phone: Reading 8 pages. After both show "Synced", both show **Full** and two entries.
   - [ ] **The owner's scenario.**
     - Computer: add an entry "test delete", then wait for "Synced".
     - Phone: refresh until it appears, turn on **airplane mode**, then edit the entry's note 5 times.
     - Computer: delete the entry.
     - Phone: turn airplane mode off and wait for "Synced". The entry is gone on both devices.
     - Refresh both twice: it never comes back.
   - [ ] **Offline edit vs online edit.** Phone offline: edit entry A. Computer: add entry B. Reconnect: both A's edit and B are there.
   - [ ] **Habit delete vs offline add.**
     - Phone offline: add an entry to Workout.
     - Computer: Profile → delete Workout.
     - Reconnect: Workout and the entry are gone on both devices.
   - [ ] **Coding session.**
     - Computer: log 50 minutes.
     - Phone offline: edit it to 60 minutes.
     - Computer: delete it.
     - Reconnect: it's gone, and the coding day returns to what it was before.
4. Delete the test account: Profile → **Delete account**, signed in as the test user.

If anything differs from the expected result, note what you saw and on which device. Claude can then
read the test account's stored data, read-only, to see why.
