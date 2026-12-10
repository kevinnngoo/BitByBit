# Habit pages, activity journal and reliable sync: design

Status: approved by the owner · 2026-12-09 · Project 1 of 2 (project 2: deeper programming analytics)

## 1. Intent

Habits today are checkboxes: tap Min or Full, nothing else. The owner wants every habit to become a
meaningful record of growth, so that after 30, 90 or 365 days a user can see what they did, what they
learned, and how consistent they were. BitByBit's philosophy is that small improvements compound;
programming is the specialty, reading, fitness and custom habits are lightweight supporting habits.

This project builds the foundation: a page per habit, an activity journal made of optional detailed
entries, editable history, and sync that never loses or resurrects data. Project 2 (languages, concepts,
mastery over time, Pro analytics) builds on it and gets its own design.

### Goals
- Every habit is clickable and opens its own page: calendar, statistics, activity journal.
- Optional detailed entries (quantity, duration, notes, a few type-specific fields), several per day.
- Entries can be added for any past date, edited and deleted.
- Rewards (goal credit, streaks, XP) keep the existing 7-day backfill limit; credit already earned is never
  lost just because time passes; edits never pay twice.
- Lifetime statistics count every entry, whatever its date.
- Quick Min/Full logging stays exactly as fast as today and is independent of journal entries.
- Sync of edits and deletions is deterministic across devices, offline periods and wrong clocks.
- Existing data (habits, completions, sessions, challenges, XP) survives a tested migration unchanged.

### Non-goals
- Workout programs, sets/reps, exercise libraries (not a Hevy competitor).
- Book catalogues, covers, ratings, reading lists (not a Goodreads competitor).
- Programming analytics beyond what already exists (project 2).
- A per-row database or server-side merge (Option B/C, rejected below).
- Tombstone compaction (designed in §5.7, not built).

### Anti-goals (would make this a failure even if it works)
- Logging feels like filling in a form. Detail must stay optional; one tap still logs a day.
- A deleted entry comes back, or a note disappears because Min was undone.
- Backdating becomes a way to farm XP or repair old streaks.
- Pressure or shame: no "you broke your streak" copy, no nagging to fill notes.
- A major redesign. This extends the existing hybrid design system and screens.

## 2. Approaches (decided)

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | Keep the single synced document (`user_state`, guarded by a revision number) and make the client-side merge exact: stable IDs, per-record revisions, tombstones, a deterministic total order. | No DB or RLS changes; offline unchanged. Tombstones stay in the document (small). | **Chosen by the owner.** |
| B | A `habit_entries` table, one row per entry, server-side versioning. | Most robust at large scale, but a sync-engine and offline-queue rewrite plus new RLS for a beta. | Rejected for now; A can migrate to B later because records already carry IDs and revisions. |
| C | Operation log / CRDT replayed on each device. | Most powerful, far beyond a habit journal's needs. | Rejected. |

## 3. Current state (what this builds on)

- **Storage:** `AppState` (`src/domain/types.ts`, `STATE_VERSION = 2`) in localStorage, validated with Zod.
  `src/storage/local.ts` runs `MIGRATIONS[n]` (v_n → v_n+1); data with a *newer* version is never
  overwritten (`issue: "newer-version"`).
- **Cloud:** one JSON document per user in `user_state`, written by `save_state(p_state, p_expected_revision)`;
  a stale revision raises `40001` → the client reloads, merges (`src/sync/merge.ts`) and retries
  (`src/sync/reconcile.ts`). A remote copy the client can't parse is never overwritten.
- **Merge today:** habits/sessions union by id with remote winning; completions deduped by
  (habit, date, source) keeping the higher level. No tombstones, so deletions can reappear.
- **Completions:** one per (habit, date, source ∈ manual|challenge|session); effective level = max.
  Manual undo deletes the record. Sessions roll up into a `session` completion (minutes vs full-goal amount).
- **XP and statistics are derived**, never stored (`src/domain/xp.ts`, `progress.ts`): one award per
  habit-day at its effective level, so recomputation can't double-pay.
- **Backfill:** `BACKFILL_DAYS = 7` for manual completions and sessions.
- **Habit categories:** coding | fitness | reading | custom; habits have `unit` and goal `amount`s
  (e.g. Reading: min 2 pages, full 20 pages; Coding full = N minutes).

## 4. Data model (state version 3)

### 4.1 Version metadata on mutable records
Habits, completions, coding sessions and the new entries carry:

```ts
interface VersionMeta {
  rev: number;        // starts at 1; every local change sets rev = (highest rev this device knows for the key) + 1
  updatedAt: string;  // ISO time of the change, device clock (tiebreak only, never trusted for ordering deletions)
  editedBy: string;   // random id of the device that made the change (localStorage, not synced state)
}
```

Attempts (write-once, existing `pickAttempt` rule), reports (append-only) and the profile (existing rule)
are unchanged.

### 4.2 Journal entries (new)

```ts
interface HabitEntry extends VersionMeta {
  id: string;               // permanent, random; never reused
  habitId: string;
  date: LocalDate;          // the day the activity happened (any past date, never future)
  quantity?: number;        // in the habit's unit: pages, km, glasses…
  durationMinutes?: number;
  title?: string;           // reading: book · fitness: workout type · custom: optional label (≤ 80)
  detail?: string;          // reading: chapter/section (≤ 80)
  note?: string;            // what you did / learned (≤ 1000)
  createdAt: string;
}
```

Fields shown per habit type (all optional; an entry needs at least one filled field):

| Habit | Form fields | Counts toward goal |
|---|---|---|
| Reading | Book, chapter, pages, note ("takeaways") | pages |
| Fitness | Workout type (chips: strength, cardio, run, walk, yoga, sport, other + free text), duration, note | duration |
| Custom | Amount in the habit's unit, duration, note | amount if the habit has a unit, else duration |
| Coding | Not entries: **coding sessions** remain the programming log (see §4.4) | minutes (existing) |

### 4.3 Tombstones (new)

```ts
interface Tombstone {
  kind: "entry" | "session" | "habit" | "completion";
  key: string;      // entry/session/habit id, or "habitId|date|source" for completions
  rev: number;
  deletedAt: string;
  editedBy: string;
}
```

Stored in `state.tombstones`. Live arrays never contain deleted records, so every existing statistic,
XP and progress function keeps working without filters.

### 4.4 Coding sessions
Gain `VersionMeta`, an optional `language` (defaults to the profile language in the form) and the same
`credit` field as entries (§4.6). Sessions are the programming habit's journal entries: project, topic,
duration, notes ("what I learned"). They get the full journal treatment: any past date, editable,
deletable, same credit rules. No parallel entry type for coding.

### 4.5 Completions
Gain `VersionMeta`. Only two sources stay stored: `manual` (quick Min/Full) and `challenge`. The stored
`session` completions are replaced by credit carried on the sessions themselves (§4.6, migrated in §8).
Manual Min/Full is untouched by entries and vice versa; the effective level is still the max across
sources.

### 4.6 Credit lives on the entry (builder-check resolution, my call)
Each entry and session stores `credit: "none" | "minimum" | "full"`: the level that day had reached
when this record was last saved inside the credit window. The day's entry/session credit is
**derived at read time**: the max `credit` over that day's live entries (or sessions). Consequences:
- The merge never recomputes anything and never looks at "today", so it stays a pure join (§5.2).
- Concurrent edits resolve per record; the winning record carries its own credit, so credit earned on
  any device survives.
- Changing a habit's goal amounts later doesn't rewrite past credit (it is a snapshot).
- "Today" matters only when a device writes a record, which is when the 7-day rule applies anyway.

`effectiveCompletions(state)` = stored completions ∪ virtual completions derived from entry/session
credit. XP, streaks, consistency, the calendar and beta metrics read through it, so they need no other
change.

## 5. Sync and merge

### 5.1 Two kinds of record identity
- **Content records** (entries, sessions, habits): random ids, never recreated. **Deletion is final**: once
  a tombstone exists for an id, that id is dead on every device forever, whatever revisions any device
  holds. An offline device that edited the entry five times still loses to the deletion.
- **Toggle records** (completions): keyed by (habit, date, source) and legitimately re-created (undo, then
  log again). A deletion is just another version of the key: Min on → off → on is rev 1 → tombstone rev 2 →
  live rev 3. Higher rev wins.

### 5.2 The merge is a join (max over a total order)
For every key, collect all versions from both sides (live records and tombstones) and keep the greatest
under this order, compared field by field:

1. `final` (content tombstone) beats everything.
2. higher `rev`
3. tombstone beats live at the same rev
4. later `updatedAt`
5. `editedBy` (string compare)
6. canonical JSON of the record (string compare): only reached by byte-identical-metadata twins

Because the result is "the maximum of a set under a total order", the merge is **commutative,
associative and idempotent** by construction, and every device converges to the same state no matter
the order or number of syncs (duplicate sync attempts are no-ops). Content tombstones for an id also
remove that id's live record and, for habits, cascade (§5.5).

### 5.3 Clocks
Ordering is by `rev` (a per-key logical counter), not wall time. A wrong device clock can only decide
which of two *concurrent* edits at the same rev wins, never whether a deletion holds or whether an
older edit overwrites a newer one. `createdAt`/`updatedAt` are display and tiebreak data only.
`LocalDate`s are chosen by the user, not derived from clocks.

### 5.4 The owner's scenario and the cases to test
| Case | Result |
|---|---|
| PC logs 15 pages (rev 1); phone offline edits to 20 (rev 2); PC deletes (tombstone); phone reconnects | Deleted (content deletion is final). |
| Phone offline edits the entry 5 times (rev 6); PC deleted at rev 2 | Deleted. |
| PC and phone both edit the same entry offline (both rev 2) | Same winner on both devices (later `updatedAt`, then `editedBy`). |
| Both devices delete the same entry | One tombstone, idempotent. |
| Min undone on PC (rev 2), re-logged on phone after syncing (rev 3) | Logged. |
| Old device returns after weeks with stale copies of deleted records | Tombstones in the cloud remove them; nothing reappears. |
| Old *app version* (v2) device | Can't parse v3 → never writes (existing guarantee). Also add a server check, §5.6. |
| Same push sent twice | Second is a revision conflict → reload → merge is a no-op → save. |

### 5.5 Cascades
Deleting a habit writes tombstones for the habit and all of its entries and completions; sessions belong
to the coding habit, which can't be deleted (existing rule). Archive is an edit, not a deletion.

### 5.6 Server-side guard (small DB migration)
`save_state` rejects a document whose `version` is lower than the stored one (`raise … using errcode =
'22023'`), so even a buggy old client can't downgrade the cloud copy. The client shows "BitByBit was
updated; reload to keep syncing." Covered by the PGlite verify tests.

### 5.7 Tombstone cleanup (documented, not built)
Size: about 150 bytes each; a heavy user deleting 5 things a day adds ~270 KB a year, fine for the beta.
Future compaction: tombstones older than a horizon H (e.g. 400 days) may be dropped. Safe only together
with a **stale-device rule**: each device stores the time of its last successful sync; a device whose last
sync is older than H must, on reconnect, discard local content records that are absent remotely and were
created before its last sync (they were known to the cloud and deleted since), keeping only records
created after its last sync. Until that rule ships, tombstones are kept forever.

## 6. Rewards

- **Recording is unlimited:** entries can be dated any day up to today, with only a sanity floor of
  2000-01-01. They may predate the habit (a book read before the habit was created); such entries
  never earn credit.
- **Credit window:** an entry earns goal credit only if `today − 7 ≤ date ≤ today` and
  `date ≥ habit.createdOn`, the same rule as manual completions and sessions.
- **How entries earn credit:** when an entry (or session) on date D is added, edited or deleted while D is
  inside the window, the device recomputes the day's level from that day's live records (sum of the goal
  metric, §4.2; rule for unmeasured entries: see §6.1) and writes it as `credit` on every live record of
  that day whose credit changed (each such write bumps that record's rev).
- **Credit is frozen after the window:** for D outside the window, a change may only *lower* records'
  `credit` (to the recomputed level), never raise it; new records dated outside the window get
  `credit: "none"`. Credit legitimately earned stays.
- **Deleting removes that entry's credit at any age (owner decision)**: the day is recomputed from the
  remaining records (lower-only outside the window), so other entries, sessions and the manual Min/Full
  from that day keep counting. Editing, deleting, re-creating or re-dating an old entry can never create
  or raise credit for a day outside the window. Each of these cases gets a regression test.
- **Moving an entry to another date** is treated as delete-from-old-day + add-to-new-day for credit.
- **No duplicate XP:** XP is derived per habit-day from the effective level, so editing or re-saving
  entries, merging devices, or both Min and an entry on the same day can never pay twice.

### 6.1 "Counts as" (owner decision)
Every entry and session has `counts: "none" | "minimum" | "full"`, chosen in the form as
**Counts as: Min · Full · Just a note**. When the habit's goals have amounts, the form pre-selects the level
the entered amount reaches (sum of the day's entries); the user can override it. Without amounts the
default is Min. "Add a note?" after a quick Min/Full creates a separate entry with `counts: "none"`.
The day's level from entries = the max of `counts` over that day's live entries and the level the summed
amounts reach. Sessions default `counts` from minutes vs the full-goal amount, as today.
- **Lifetime statistics** (pages, minutes, workouts, sessions) sum all live entries/sessions regardless of
  date or credit.

## 7. Experience

Uses the existing hybrid design system: tokens in `globals.css`, `Card`, `Pill`, `Button`, `Dialog`,
`HabitIcon`, `DayGlyph`, Bit Calendar styling, IBM Plex Sans / Pixelify Sans, habit colour tokens
`--hc-<color>-*`. No new visual language.

### 7.1 Getting there
- Sidebar habit names become links to the habit page (desktop).
- On Today, each habit's name becomes a link with a subtle chevron (desktop and mobile; mobile has no
  sidebar).
- Profile → Habits rows link to the page; pencil/archive/delete stay.

### 7.2 Quick logging stays
Today's row keeps Min/Full exactly as now. New: a small **"+ Add details"** button (coding keeps its
existing **Session** button). After a quick Min/Full, a quiet "Add a note?" link appears for that row
until the day ends; it never nags.

### 7.3 Entry sheet
A `Dialog` (bottom sheet on mobile): date (defaults to today; picker allows any past date), the
type-specific fields from §4.2, note. A one-line hint states the reward rule only when relevant:
"Recorded in your journal. Days more than a week ago don't count toward streaks or XP." On save, the
day's bit fills with the existing animation.

### 7.4 Habit page (desktop)
```
┌ Reading ─────────────────────────────────────────────── [+ Add entry] [✎] ┐
│ "I am becoming a consistent reader."                                       │
│ [ 7d | 30d | 90d | 365d | All ]                                            │
│ ┌ Days logged ┐ ┌ Pages read ┐ ┌ Consistency ┐ ┌ Best streak ┐            │
│ │     12      │ │    148     │ │    86%      │ │   9 days    │            │
│ └─────────────┘ └────────────┘ └─────────────┘ └─────────────┘            │
│ ┌ December 2026 ‹ › ─────────────┐ ┌ Pages per week (range) ─────────────┐ │
│ │ M T W T F S S                  │ │ ▁▃▅▂▇▆▄ …                            │ │
│ │ bits: full / min / missed / –  │ └─────────────────────────────────────┘ │
│ └────────────────────────────────┘                                         │
│ Activity journal                                                           │
│ Wed 9 Dec · Full ●                                                         │
│   15 pages · Atomic Habits · Ch. 3                                [✎] [🗑] │
│   "Making habits obvious: design the environment…"                         │
│ Tue 8 Dec · Min ●                                                          │
│   Logged with Min (no details)                       [+ Add details]       │
└────────────────────────────────────────────────────────────────────────────┘
```

### 7.5 Habit page (mobile)
```
‹ Reading                [+]
"I am becoming a consistent reader."
[7d][30d][90d][365d][All]   (scrolls)
┌ 12 days ┐┌ 148 pages ┐
┌ 86%     ┐┌ best 9    ┐
December 2026  ‹ ›
M T W T F S S  (bits)
Activity journal
Wed 9 Dec · Full
 15 pages · Atomic Habits · Ch 3   ⋯
 Making habits obvious…
```

### 7.6 Ranges
7d and 30d: stat tiles + month calendar + daily bars. 90d and 365d: stat tiles + a compact year-style
Bit grid (existing Bit Calendar component) + weekly bars. "All": lifetime totals. Consistency uses the
existing `consistency(habit, ctx, days)`; it never counts today/this week against the user.

### 7.7 Per type
- **Reading:** totals pages and books (distinct titles); "Currently reading" = latest title, pre-filled
  in the next entry.
- **Fitness:** total workouts and minutes; workout-type breakdown as a simple list.
- **Custom:** total in the habit's unit and minutes.
- **Programming (richest):** time coded (sessions), daily challenges done and accuracy, questions
  answered, practice sessions, topics touched (from attempts + existing skill map mastery), projects
  (distinct session projects), language split by session minutes, link to Skill map. Journal shows each
  day's challenge result ("Java · 2/5 · Strings, Loops") and sessions with notes. Reuses existing domain
  functions (`insights.ts`, `skill-map.ts`); deeper analytics wait for project 2.

### 7.8 Tone
Encouraging, factual: "148 pages since November." No streak-loss warnings, no empty-state guilt
("No entries yet. Add one when you've got something to remember.").

## 8. Migration (v2 → v3)

`MIGRATIONS[2]`: add `entries: []`, `tombstones: []`; give every habit, completion and session
`rev: 1`, `updatedAt` (completion's own `updatedAt`, otherwise `createdAt`), `editedBy: "legacy"`;
move each stored `session` completion's level onto that day's sessions as `credit` (so the derived level
equals the stored one) and drop the `session` completions; set `version: 3`. Pure, idempotent, no data removed. The same migration runs on the cloud copy when a
v3 client loads it (via `parseStoredState`), then the v3 document is saved. Old v2 apps stop writing
(they can't parse v3, and the server guard rejects downgrades); the service worker update brings them
to v3.

Tests: fixtures of real v2 states (including the beta owner's shape) migrate with identical habits,
completions, sessions, attempts, XP total, streaks and consistency before vs after; migrating twice equals
once; v2 local + v3 remote and v3 local + v2 remote merge losslessly.

## 9. Privacy
Journal notes are personal content. They stay in the user's browser and their own account (already the
case for session notes); never sent to telemetry, error reports or any third party. The privacy page gains
one sentence naming journal notes. Error scrubbing already drops message text that isn't BitByBit's own.

## 10. Testing (pure domain + sync, Vitest; e2e smoke)
- Merge properties (randomised/property-style): commutative, associative, idempotent over generated
  histories; convergence of N devices syncing in any order.
- Every row of §5.4; multiple offline edits vs delete; concurrent edits; double delete; duplicate pushes
  via the fake `CloudAdapter`; stale device with old copies.
- Reward boundaries: entries dated today−7 earn credit, today−8 don't; credit earned at today−6 still
  counts 30 days later; editing outside the window can lower but not raise; Min and entry on the same day
  pay once at the max level; future dates rejected.
- Migration fixtures (§8). Existing 155 tests stay green.
- PGlite: server version guard.
- Playwright: add an entry, edit it, delete it, open the habit page from the sidebar and from Today on
  mobile width.

## 10.1 Plan gating
Everything in this project is free, including all ranges and the programming page (the owner: basic
habit logging stays free; advanced developer analytics become Pro in project 2). No plan checks added.

## 11. Left to the builder
- Exact URL for habit pages given the static export (`npm run build:static`): a dynamic segment needs
  `generateStaticParams`, so a client-resolved route such as `/habit?id=…` or a catch-all with client
  lookup; pick whichever works in both builds.
- Component breakdown, chart primitive (reuse existing bars/Bit grid where possible).
- Device id storage key and generation.
- Whether `beta-metrics` gains a `journal_entry` counter (needs the metric check constraint migrated);
  optional.
