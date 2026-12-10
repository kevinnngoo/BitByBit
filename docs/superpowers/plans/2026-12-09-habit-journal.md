# Habit Pages, Activity Journal and Reliable Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every habit its own page with stats, a calendar and an editable activity journal, backed by
versioned records and a deterministic merge so edits and deletions sync without loss or resurrection.

**Architecture:** State v3 adds `entries` and `tombstones`, version metadata on habits/completions/sessions,
and per-record `counts`/`credit`. The cloud stays one document; `mergeStates` becomes a join (max over a
total order per key). Entry/session credit is stored on the records and turned into virtual completions by
`effectiveCompletions`, which every stat reads.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Zod 4, Vitest, Playwright, Supabase (PGlite tests).

**Spec:** `docs/superpowers/specs/2026-12-09-habit-journal-design.md`

## Global Constraints
- `BACKFILL_DAYS = 7` governs credit only; entries/sessions accept any date ≤ today and ≥ `2000-01-01`.
- Credit levels: `"none" | "minimum" | "full"`; XP rules in `src/domain/xp.ts` unchanged.
- Limits: entry `note` ≤ 1000, `title`/`detail` ≤ 80; session `language` ∈ `LANGUAGE_IDS`.
- Domain code pure with explicit `today`/`now`; no React or storage in `src/domain/`.
- Colours/spacing from tokens in `src/app/globals.css`; no hex in components.
- Copy: no shame or streak-loss pressure; sentence case; journal notes never sent to telemetry.
- `npm run check` passes before every commit; existing tests stay green.

## Review Focus
1. A v2 state from an existing user (completions incl. `session` source, sessions, attempts) migrates with identical XP, streaks and calendar levels → owned by Task 1 (fixture test).
2. A device offline across midnight / in a different timezone writes credit for "today" → merge must not care; tested in Task 2 by merging states with credit written under different `today`s.
3. Deleting a habit while another device adds an entry to it → entry must not reappear under a missing habit (Task 2, cascade test).
4. Editing an old entry's date into the window → earns credit only as a new in-window record; editing within the old day cannot raise credit (Task 4 tests).
5. Habit page opened with an unknown/deleted id → friendly "This habit doesn't exist anymore" with a link back, not a crash (Task 7).

---

### Task 1: State v3 types and migration

**Files:**
- Modify: `src/domain/types.ts` (STATE_VERSION 3; `versionMetaSchema`; `habitEntrySchema`; `tombstoneSchema`; `creditLevelSchema`; meta on habit/completion/session; session gains `language?`, `counts`, `credit`; completion source enum becomes `["manual","challenge"]`; `appStateSchema` gains `entries`, `tombstones`)
- Modify: `src/storage/local.ts` (`MIGRATIONS[2]`)
- Modify: `src/domain/state.ts` (`createInitialState` includes empty arrays; `ActionContext` gains `deviceId: string`)
- Modify: `src/store/app-store.ts` (`actionContext` supplies `deviceId` from localStorage key `bitbybit:device-id`, created once with `newId()`)
- Modify: `src/domain/test-helpers.ts` (`ctxFor` → `deviceId: "test-device"`; `makeHabit`/`done` include meta)
- Test: `src/storage/local.test.ts`, new fixture `src/storage/fixtures/v2-state.json`

**Interfaces:**
- Produces: `type CreditLevel = "none"|"minimum"|"full"`; `VersionMeta {rev:number; updatedAt:string; editedBy:string}`; `HabitEntry` (spec §4.2 + `counts: CreditLevel; credit: CreditLevel`); `Tombstone {kind:"entry"|"session"|"habit"|"completion"; key:string; rev:number; deletedAt:string; editedBy:string}`; `CodingSession` + `{language?, counts, credit} & VersionMeta`; `ActionContext.deviceId`.

- [ ] **Step 1: Write failing tests** in `local.test.ts`: `migrates a v2 state to v3 without losing anything` (load fixture → version 3; habits/attempts deep-equal ignoring meta; every habit/completion/session has `rev: 1, editedBy: "legacy"`; no completion has source `session`; each session day's max `credit` equals the old `session` completion level; `entries` and `tombstones` empty), `migrating twice equals once`, `computeXp before == computeXp(effective) after` (the latter becomes green in Task 3; mark `it.todo` until then).
- [ ] **Step 2: Run** `npx vitest run src/storage` → FAIL.
- [ ] **Step 3: Implement** schemas and `MIGRATIONS[2]` (sessions with no matching completion get `credit: "none"`; `counts` = the old completion level or `"minimum"`).
- [ ] **Step 4: Run** `npx vitest run` → all pass except todo; `npx tsc --noEmit` clean (fix call sites by adding meta via helpers from Task 2 only where needed; temporary `meta()` stubs are acceptable if replaced in Task 2).
- [ ] **Step 5: Commit** `feat: state v3 with versioned records, entries and tombstones`.

### Task 2: Versioning helpers and deterministic merge

**Files:**
- Create: `src/domain/versioning.ts`
- Modify: `src/sync/merge.ts` (rewrite `mergeStates`)
- Test: `src/domain/versioning.test.ts`, `src/sync/merge.test.ts` (new), keep `src/sync/sync.test.ts` green

**Interfaces:**
- Produces: `nextMeta(prevRev: number, ctx: ActionContext): VersionMeta`; `knownRev(state: AppState, kind: Tombstone["kind"], key: string): number` (max of live record and tombstone); `completionKey(c: {habitId:string;date:string;source:string}): string` = `` `${habitId}|${date}|${source}` ``; `compareVersions(a: Versioned, b: Versioned): number` implementing spec §5.2 order (content tombstone final > rev > tombstone-at-same-rev > updatedAt > editedBy > canonical JSON); `mergeStates(local, remote): AppState` (unchanged signature).

- [ ] **Step 1: Failing tests** in `merge.test.ts`, one per spec §5.4 row (names = the row's case), plus: `merge is commutative`, `associative`, `idempotent` over 200 randomly generated histories (seeded with `seededRandom` from `src/domain/challenge.ts`); `deleting a habit removes entries added concurrently on another device`; `credit written under different todays merges identically in either order`; `attempts and profile keep their existing rules`.
- [ ] **Step 2: Run** `npx vitest run src/sync src/domain/versioning.test.ts` → FAIL.
- [ ] **Step 3: Implement.** Merge = for each kind, group live records and tombstones by key, keep the max by `compareVersions`; content-kind tombstones always win; after resolving habits, drop entries/completions whose habit is tombstoned; keep the winning tombstones in `tombstones`.
- [ ] **Step 4: Run** `npx vitest run` → pass.
- [ ] **Step 5: Commit** `feat: deterministic merge with revisions and tombstones`.

### Task 3: Credit rules and effective completions

**Files:**
- Create: `src/domain/credit.ts`
- Modify: `src/domain/xp.ts`, `src/domain/achievements.ts`, `src/domain/beta-metrics.ts`, `src/features/calendar/calendar-data.ts`, `src/features/progress/progress-view.tsx`, `src/features/today/today-view.tsx` (all read `effectiveCompletions(state)` instead of `state.completions`)
- Test: `src/domain/credit.test.ts`; un-todo the XP fixture test from Task 1

**Interfaces:**
- Produces: `goalMetric(habit: Habit, r: {quantity?:number; durationMinutes?:number}): number | undefined` (reading/custom-with-unit → quantity; fitness/custom-without-unit → duration; coding → durationMinutes); `suggestedCounts(habit: Habit, dayRecords: CreditRecord[], draft: {quantity?:number; durationMinutes?:number}): CreditLevel`; `dayLevel(habit: Habit, records: CreditRecord[]): CreditLevel` (max of `counts` and the level the summed metric reaches against goal amounts); `inCreditWindow(habit: Habit, date: LocalDate, today: LocalDate): boolean` (`date ≤ today`, `diffDays ≤ BACKFILL_DAYS`, `date ≥ habit.createdOn`); `applyDayCredit<T extends CreditRecord>(habit, records: T[], date, today): T[]` (inside window → every record's `credit = dayLevel`; outside → `credit = min(old, dayLevel)`; returns only changed records); `effectiveCompletions(state: AppState): Completion[]` (stored + one virtual completion per (habit, date) for entries and per date for sessions where max credit ≠ "none", sources `"entry"` / `"session"` as a widened `EffectiveSource` type, ids `entry:<habit>:<date>`).

- [ ] **Step 1: Failing tests:** amounts (Reading 1 page → none; 2 → minimum; 20 summed over two entries → full); `counts: "full"` on Workout entry → full; `"none"` note never credits; window boundary today−7 credits, today−8 doesn't; `before habit createdOn never credits`; outside window `applyDayCredit` can lower but never raise; `effectiveCompletions` gives one virtual record per day regardless of entry count; XP fixture equality.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npx vitest run` → pass.
- [ ] **Step 5: Commit** `feat: per-record credit and effective completions`.

### Task 4: Journal and session actions

**Files:**
- Modify: `src/domain/state.ts`
- Test: `src/domain/journal.test.ts` (new); update `src/domain/state.test.ts`

**Interfaces:**
- Consumes: Task 2 `nextMeta`, `knownRev`, `completionKey`; Task 3 `applyDayCredit`, `inCreditWindow`.
- Produces: `EntryDraft {habitId; date; quantity?; durationMinutes?; title?; detail?; note?; counts: CreditLevel}`; `addEntry(state, draft, ctx): AppState`; `updateEntry(state, id, draft, ctx)`; `deleteEntry(state, id, ctx)`; `SessionDraft` gains `language?`, `counts`; `addSession`, `updateSession(state, id, draft, ctx)`, `deleteSession` (any date ≥ 2000-01-01 and ≤ today); `setManualCompletion` writes meta and a `completion` tombstone on undo (re-log gets `rev = knownRev + 1`); `deleteHabit` writes tombstones for the habit, its entries and completions; `updateHabit`/`setHabitArchived` bump meta.
- Rules: every mutation of an entry/session recomputes credit for the affected day(s) via `applyDayCredit` (a date change recomputes both the old and the new day); new records outside the window get `credit: "none"`.

- [ ] **Step 1: Failing tests** (owner's regression list): `deleting one of two entries keeps the day's credit`; `deleting the only entry outside the window removes its credit`; `manual Min survives deleting the day's entries`; `undoing Min keeps entries and their notes`; `editing an old entry cannot raise credit`; `re-creating an old entry earns no credit`; `moving an old entry into the window credits the new day only`; `moving an entry out of the window removes credit from the old in-window day`; `future dates are rejected`; `a 2-month-old entry counts in lifetime totals but not XP`; `editing an entry ten times leaves XP unchanged`; sessions: same rules plus `session longer than the full goal earns full`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** `npx vitest run` → pass.
- [ ] **Step 5: Commit** `feat: journal entries and editable sessions with frozen credit`.

### Task 5: Server downgrade guard

**Files:**
- Create: `supabase/migrations/20261209000000_state_version_guard.sql` (`save_state` raises `errcode '22023'`, message `state version downgrade`, when `(p_state->>'version')::int < (existing.state->>'version')::int`)
- Modify: `src/sync/engine.ts` (map `22023` → status error "BitByBit was updated. Reload to keep syncing.")
- Test: `supabase/tests/schema.verify.test.ts` (`rejects saving an older state version`, `accepts same or newer`)

- [ ] **Step 1: Failing PGlite tests.** **Step 2:** `npm run verify:questions` (or the vitest verify config) → FAIL. **Step 3: Implement.** **Step 4:** run → pass.
- [ ] **Step 5: Commit** `feat: refuse state version downgrades on the server`. (Applying to production happens at deploy, with the owner's go-ahead.)

### Task 6: Habit stats

**Files:**
- Create: `src/domain/habit-stats.ts`
- Test: `src/domain/habit-stats.test.ts`

**Interfaces:**
- Produces: `type StatRange = 7 | 30 | 90 | 365 | "all"`; `habitStats(state: AppState, habit: Habit, range: StatRange, today: LocalDate, weekStartsOn: Weekday): { daysLogged: number; total?: {value:number; unit:string}; minutes: number; consistency: Consistency; bestStreak: number; currentStreak: number; buckets: {label:string; value:number}[] }` (daily buckets for 7/30, weekly for 90/365, monthly for "all"; lifetime totals include all live entries/sessions); `journalDays(state, habit, limit, before?): {date; level; records: (HabitEntry|CodingSession)[]; challenge?: {language; correct; total; topics:string[]}}[]` (newest first); `programmingSummary(state, range, today)`: `{minutes; challenges; accuracy; questions; practice; projects:string[]; minutesByLanguage: Record<LanguageId,number>; topics:string[]}` reusing `insights.ts`/`skill-map.ts`.

- [ ] **Step 1: Failing tests** with fixed data for each range, lifetime vs range totals, journal ordering and grouping, programming summary language split. **Step 2:** FAIL. **Step 3:** implement. **Step 4:** pass.
- [ ] **Step 5: Commit** `feat: habit statistics and journal grouping`.

### Task 7: Entry sheet, session edit, habit page and navigation (UI)

Use the frontend-design skill's restraint: extend existing components; no new visual language.

**Files:**
- Create: `src/features/journal/entry-dialog.tsx` (fields per spec §4.2/§6.1; "Counts as" segmented control pre-selected by `suggestedCounts`; date input any past date; reward hint copy from spec §7.3; Reading pre-fills the latest book title; edit + delete with confirm)
- Modify: `src/features/sessions/session-dialog.tsx` (any past date via date input, `language`, `counts`, edit mode with `sessionId`)
- Create: `src/app/(app)/habit/page.tsx` + `src/features/habit/habit-view.tsx` (URL `/habit?id=<habitId>`, `useSearchParams` inside `<Suspense>` so both normal and static builds work; layout per spec §7.4/§7.5; range tabs; stat tiles; month calendar reusing `DayGlyph`/Bit Calendar; bars; journal; programming variant per §7.7; unknown id → empty state with link to Today)
- Modify: `src/features/shell/app-shell.tsx` (sidebar habit names → `Link` to `/habit?id=`), `src/features/today/habit-row.tsx` (name links to the page; "+ Add details" button; "Add a note?" link after a manual log today), `src/features/profile/profile-view.tsx` (habit rows link)
- Modify: `src/app/privacy/page.tsx` (one sentence: journal notes stay in the browser and the user's account)
- Test: `e2e/journal.spec.ts` (add entry from Today, see it on the habit page, edit, delete; open the page from the sidebar at desktop width and from Today at 390px)

- [ ] **Step 1: Write the Playwright test.** **Step 2:** `npm run build && npm run test:e2e -- journal` → FAIL.
- [ ] **Step 3: Implement** the components; check in the browser at 1280px and 390px, light and dark.
- [ ] **Step 4:** e2e passes; `npm run check` passes.
- [ ] **Step 5: Commit** `feat: habit pages, entry sheet and journal`.

### Task 8: Wrap-up
- [ ] Update `HANDOFF.md` (journal shipped; tombstone compaction and project 2 next) and `docs/BACKLOG.md`.
- [ ] `npm run check`, `npm run verify:questions`, e2e → all pass.
- [ ] Commit `docs: handoff for the habit journal`; push; open PR.
