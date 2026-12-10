import { describe, expect, it } from "vitest";
import { indexCompletions, levelOn } from "./completions";
import { effectiveCompletions } from "./credit";
import {
  addEntry,
  addSession,
  codingHabit,
  completeOnboarding,
  createInitialState,
  deleteEntry,
  deleteHabit,
  deleteSession,
  setManualCompletion,
  settleCredit,
  updateEntry,
  updateSession,
  type EntryDraft,
} from "./state";
import { ctxFor } from "./test-helpers";
import type { AppState } from "./types";
import { computeXp } from "./xp";
import { mergeStates } from "@/sync/merge";

const TODAY = "2026-12-10";
const OLD = "2026-11-10"; // a month ago: recorded, never rewarded
const c = ctxFor(TODAY);

function setup(createdOn = "2026-11-01"): AppState {
  const ctx = ctxFor(createdOn);
  return completeOnboarding(
    createInitialState(ctx.now, "UTC"),
    { learningTopics: [], dailyMinutes: 30, codingSchedule: { kind: "daily" }, extras: ["reading", "fitness"] },
    ctx,
  );
}
const reading = (s: AppState) => s.habits.find((h) => h.category === "reading")!;
const workout = (s: AppState) => s.habits.find((h) => h.category === "fitness")!;
const level = (s: AppState, habitId: string, date: string) => levelOn(indexCompletions(effectiveCompletions(s)), habitId, date);
function withEntry(over: Partial<EntryDraft>, ctx = c): AppState {
  const s = setup();
  return addEntry(s, draft(s, over), ctx);
}
const draft = (s: AppState, over: Partial<EntryDraft> = {}): EntryDraft => ({ habitId: reading(s).id, date: TODAY, quantity: 10, counts: "minimum", ...over });

describe("journal entries", () => {
  it("allows several entries a day and sums them toward the goal", () => {
    let s = setup();
    s = addEntry(s, draft(s, { quantity: 12, title: "Atomic Habits" }), c);
    s = addEntry(s, draft(s, { quantity: 8, note: "Ch. 3: make it obvious" }), c);
    expect(s.entries).toHaveLength(2);
    expect(level(s, reading(s).id, TODAY)).toBe("full");
  });

  it("rejects future dates and empty entries", () => {
    const s = setup();
    expect(addEntry(s, draft(s, { date: "2026-12-11" }), c)).toBe(s);
    expect(addEntry(s, { habitId: reading(s).id, date: TODAY, counts: "minimum" }, c)).toBe(s);
  });

  it("records a month-old entry in the journal without XP or credit", () => {
    let s = setup();
    const xp = computeXp(s).total;
    s = addEntry(s, draft(s, { date: OLD, quantity: 30 }), c);
    expect(s.entries).toHaveLength(1);
    expect(level(s, reading(s).id, OLD)).toBeNull();
    expect(computeXp(s).total).toBe(xp);
  });

  it("deleting one of two entries keeps the day's credit", () => {
    let s = setup();
    s = addEntry(s, draft(s, { quantity: 5 }), c);
    s = addEntry(s, draft(s, { quantity: 5 }), c);
    s = deleteEntry(s, s.entries[1].id, c);
    expect(level(s, reading(s).id, TODAY)).toBe("minimum");
    expect(s.tombstones.map((t) => t.kind)).toEqual(["entry"]);
  });

  it("deleting the only entry outside the window removes its credit", () => {
    let s = withEntry({ date: "2026-12-05", quantity: 25 }, ctxFor("2026-12-05"));
    expect(level(s, reading(s).id, "2026-12-05")).toBe("full");
    s = deleteEntry(s, s.entries[0].id, ctxFor("2026-12-30"));
    expect(level(s, reading(s).id, "2026-12-05")).toBeNull();
  });

  it("credit earned inside the window stays after the window passes", () => {
    const s = withEntry({ date: "2026-12-05", quantity: 25 }, ctxFor("2026-12-05"));
    const later = { ...s }; // nothing happens for 30 days
    expect(level(later, reading(s).id, "2026-12-05")).toBe("full");
    expect(computeXp(later).total).toBe(computeXp(s).total);
  });

  it("manual Min survives deleting the day's entries", () => {
    let s = setup();
    s = setManualCompletion(s, reading(s).id, TODAY, "minimum", c);
    s = addEntry(s, draft(s, { quantity: 25 }), c);
    s = deleteEntry(s, s.entries[0].id, c);
    expect(level(s, reading(s).id, TODAY)).toBe("minimum");
  });

  it("undoing Min keeps entries and their notes", () => {
    let s = setup();
    s = setManualCompletion(s, reading(s).id, TODAY, "minimum", c);
    s = addEntry(s, draft(s, { counts: "none", quantity: undefined, note: "Loved chapter 2" }), c);
    s = setManualCompletion(s, reading(s).id, TODAY, null, c);
    expect(s.entries[0].note).toBe("Loved chapter 2");
    expect(level(s, reading(s).id, TODAY)).toBeNull();
    expect(s.tombstones.map((t) => t.kind)).toEqual(["completion"]);
  });

  it("re-logging Min after undo gets a higher revision than the tombstone", () => {
    let s = setup();
    s = setManualCompletion(s, reading(s).id, TODAY, "minimum", c);
    s = setManualCompletion(s, reading(s).id, TODAY, null, c);
    s = setManualCompletion(s, reading(s).id, TODAY, "full", c);
    expect(s.completions.find((x) => x.habitId === reading(s).id)?.rev).toBe(3);
    expect(s.tombstones).toEqual([]);
  });

  it("editing an old entry cannot raise its credit", () => {
    let s = withEntry({ date: "2026-12-05", quantity: 5 }, ctxFor("2026-12-05"));
    expect(level(s, reading(s).id, "2026-12-05")).toBe("minimum");
    s = updateEntry(s, s.entries[0].id, draft(s, { date: "2026-12-05", quantity: 50, counts: "full" }), ctxFor("2026-12-30"));
    expect(s.entries[0].quantity).toBe(50);
    expect(level(s, reading(s).id, "2026-12-05")).toBe("minimum");
  });

  it("re-creating an old entry earns no credit", () => {
    let s = withEntry({ date: "2026-12-05", quantity: 25 }, ctxFor("2026-12-05"));
    s = deleteEntry(s, s.entries[0].id, ctxFor("2026-12-30"));
    s = addEntry(s, draft(s, { date: "2026-12-05", quantity: 25 }), ctxFor("2026-12-30"));
    expect(level(s, reading(s).id, "2026-12-05")).toBeNull();
  });

  it("moving an old entry into the window credits the new day only", () => {
    let s = withEntry({ date: OLD, quantity: 25 }, c);
    s = updateEntry(s, s.entries[0].id, draft(s, { date: "2026-12-08", quantity: 25 }), c);
    expect(level(s, reading(s).id, "2026-12-08")).toBe("full");
    expect(level(s, reading(s).id, OLD)).toBeNull();
  });

  it("moving an entry out of the window removes the credit and earns none on the old date", () => {
    let s = withEntry({ quantity: 25 }, c);
    s = updateEntry(s, s.entries[0].id, draft(s, { date: OLD, quantity: 25 }), c);
    expect(level(s, reading(s).id, TODAY)).toBeNull();
    expect(level(s, reading(s).id, OLD)).toBeNull();
  });

  it("editing an entry ten times leaves XP unchanged", () => {
    let s = withEntry({ quantity: 25 }, c);
    const xp = computeXp(s).total;
    const rev = s.entries[0].rev;
    for (let i = 0; i < 10; i++) s = updateEntry(s, s.entries[0].id, draft(s, { quantity: 25 + i, note: `edit ${i}` }), c);
    expect(computeXp(s).total).toBe(xp);
    expect(s.entries[0].rev).toBe(rev + 10);
  });

  it("Counts as Full credits a workout without amounts; a note never does", () => {
    let s = setup();
    s = addEntry(s, { habitId: workout(s).id, date: TODAY, durationMinutes: 40, title: "Strength", counts: "full" }, c);
    expect(level(s, workout(s).id, TODAY)).toBe("full");
    s = addEntry(s, { habitId: workout(s).id, date: "2026-12-09", note: "Felt strong", counts: "none" }, c);
    expect(level(s, workout(s).id, "2026-12-09")).toBeNull();
  });

  it("deleting a habit leaves tombstones for it, its entries and completions", () => {
    let s = setup();
    s = addEntry(s, draft(s), c);
    s = setManualCompletion(s, reading(s).id, TODAY, "full", c);
    const id = reading(s).id;
    s = deleteHabit(s, id, c);
    expect(s.entries).toEqual([]);
    expect(s.tombstones.map((t) => t.kind).sort()).toEqual(["completion", "entry", "habit"]);
    expect(s.tombstones.find((t) => t.kind === "habit")?.key).toBe(id);
  });
});

describe("coding sessions as the programming journal", () => {
  it("accepts any past date but only credits inside the window", () => {
    let s = setup();
    s = addSession(s, { date: OLD, durationMinutes: 60, activity: "project", language: "java", counts: "minimum" }, c);
    expect(s.sessions).toHaveLength(1);
    expect(level(s, codingHabit(s)!.id, OLD)).toBeNull();
  });

  it("a session longer than the full goal earns full; edits and deletes follow the same rules", () => {
    let s = setup();
    const coding = codingHabit(s)!;
    s = addSession(s, { date: TODAY, durationMinutes: 60, activity: "project", counts: "minimum" }, c);
    expect(level(s, coding.id, TODAY)).toBe("full");
    s = updateSession(s, s.sessions[0].id, { date: TODAY, durationMinutes: 10, activity: "project", notes: "Shorter", counts: "minimum" }, c);
    expect(level(s, coding.id, TODAY)).toBe("minimum");
    expect(s.sessions[0].notes).toBe("Shorter");
    s = deleteSession(s, s.sessions[0].id, c);
    expect(level(s, coding.id, TODAY)).toBeNull();
    expect(s.tombstones.map((t) => t.kind)).toEqual(["session"]);
  });
});

describe("review fixes", () => {
  it("rejects amounts the saved state couldn't load (no corrupt state)", () => {
    let s = setup();
    expect(addEntry(s, draft(s, { quantity: 150_000 }), c)).toBe(s);
    expect(addEntry(s, draft(s, { quantity: undefined, durationMinutes: 2000 }), c)).toBe(s);
    s = addEntry(s, draft(s, { quantity: 10 }), c);
    expect(updateEntry(s, s.entries[0].id, draft(s, { quantity: 20_000_000 }), c)).toBe(s);
  });

  it("adding an entry doesn't rewrite the day's other entries (concurrent note edits survive sync)", () => {
    let s = setup();
    s = addEntry(s, draft(s, { quantity: 5, note: "first" }), c);
    const first = s.entries[0];
    s = addEntry(s, draft(s, { quantity: 20 }), c);
    expect(s.entries[0]).toBe(first);
    expect(level(s, reading(s).id, TODAY)).toBe("full");
  });
});

describe("settling credit after a sync merge", () => {
  it("entries logged on two devices the same day add up to Full", () => {
    const base = setup();
    const pc = addEntry(base, draft(base, { quantity: 12 }), { ...c, deviceId: "pc" });
    const phone = addEntry(base, draft(base, { quantity: 8 }), { ...c, deviceId: "phone" });
    const merged = mergeStates(pc, phone);
    expect(level(merged, reading(merged).id, TODAY)).toBe("minimum");
    const settled = settleCredit(merged, c);
    expect(level(settled, reading(settled).id, TODAY)).toBe("full");
    expect(settleCredit(settled, c)).toBe(settled); // nothing left to do
  });

  it("coding sessions from two devices add up to the full goal", () => {
    const base = setup();
    const pc = addSession(base, { date: TODAY, durationMinutes: 20, activity: "project" }, { ...c, deviceId: "pc" });
    const phone = addSession(base, { date: TODAY, durationMinutes: 30, activity: "docs" }, { ...c, deviceId: "phone" });
    const settled = settleCredit(mergeStates(pc, phone), c);
    expect(level(settled, codingHabit(settled)!.id, TODAY)).toBe("full");
  });

  it("never raises a day outside the 7-day window, and never lowers credit", () => {
    const base = setup();
    const at = ctxFor("2026-12-01");
    const pc = addEntry(base, draft(base, { date: "2026-12-01", quantity: 12 }), { ...at, deviceId: "pc" });
    const phone = addEntry(base, draft(base, { date: "2026-12-01", quantity: 8 }), { ...at, deviceId: "phone" });
    const merged = mergeStates(pc, phone);
    expect(settleCredit(merged, c)).toBe(merged);
  });
});
