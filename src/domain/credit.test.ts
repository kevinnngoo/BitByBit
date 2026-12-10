import { describe, expect, it } from "vitest";
import { indexCompletions, levelOn } from "./completions";
import { applyDayCredit, dayLevel, effectiveCompletions, goalMetric, inCreditWindow, suggestedCounts } from "./credit";
import { createInitialState } from "./state";
import { done, makeHabit } from "./test-helpers";
import type { AppState, CodingSession, CreditLevel, HabitEntry } from "./types";

const D = "2026-12-01";
const meta = { rev: 1, updatedAt: `${D}T12:00:00.000Z`, editedBy: "t", createdAt: `${D}T12:00:00.000Z` };
const session = (id: string, credit: CodingSession["credit"], date = D): CodingSession => ({
  id, date, durationMinutes: 20, activity: "project", counts: "minimum", credit, ...meta,
});
const entry = (id: string, habitId: string, credit: HabitEntry["credit"], date = D): HabitEntry => ({
  id, habitId, date, counts: "minimum", credit, ...meta,
});

function stateWith(parts: Partial<AppState>): AppState {
  const coding = makeHabit({ id: "code", category: "coding", track: "coding" });
  const reading = makeHabit({ id: "read", category: "reading" });
  return { ...createInitialState(meta.createdAt, "UTC"), habits: [coding, reading], ...parts };
}

describe("effective completions", () => {
  it("turns session credit into one coding completion per day at the best level", () => {
    const s = stateWith({ sessions: [session("a", "minimum"), session("b", "full"), session("c", "none", "2026-12-02")] });
    const eff = effectiveCompletions(s);
    const sessionDays = eff.filter((c) => c.source === "session");
    expect(sessionDays).toHaveLength(1);
    expect(levelOn(indexCompletions(eff), "code", D)).toBe("full");
    expect(levelOn(indexCompletions(eff), "code", "2026-12-02")).toBeNull();
  });

  it("turns entry credit into one completion per habit and day", () => {
    const s = stateWith({ entries: [entry("e1", "read", "minimum"), entry("e2", "read", "minimum"), entry("e3", "read", "none", "2026-12-02")] });
    const eff = effectiveCompletions(s).filter((c) => c.source === "entry");
    expect(eff.map((c) => [c.habitId, c.date, c.level])).toEqual([["read", D, "minimum"]]);
  });

  it("keeps stored completions and combines them at the max level", () => {
    const s = stateWith({ completions: [done("read", D, "full")], entries: [entry("e1", "read", "minimum")] });
    expect(levelOn(indexCompletions(effectiveCompletions(s)), "read", D)).toBe("full");
  });

  it("ignores entries for habits that no longer exist", () => {
    const s = stateWith({ entries: [entry("e1", "gone", "full")] });
    expect(effectiveCompletions(s).some((c) => c.habitId === "gone")).toBe(false);
  });
});

describe("credit rules", () => {
  const reading = makeHabit({ id: "read", category: "reading", unit: "pages", minimumGoal: { label: "2 pages", amount: 2 }, fullGoal: { label: "20 pages", amount: 20 } });
  const workout = makeHabit({ id: "gym", category: "fitness", minimumGoal: { label: "Short workout" }, fullGoal: { label: "Full workout" } });
  const coding = makeHabit({ id: "code", category: "coding", track: "coding", fullGoal: { label: "45 min", amount: 45 } });
  const r = (counts: CreditLevel, extra: { quantity?: number; durationMinutes?: number; credit?: CreditLevel } = {}) => ({ id: Math.random().toString(36), counts, credit: "none" as CreditLevel, ...extra });

  it("measures reading in pages, workouts and coding in minutes", () => {
    expect(goalMetric(reading, { quantity: 12, durationMinutes: 30 })).toBe(12);
    expect(goalMetric(workout, { quantity: 3, durationMinutes: 30 })).toBe(30);
    expect(goalMetric(coding, { durationMinutes: 25 })).toBe(25);
    expect(goalMetric(makeHabit({ category: "custom", unit: "km" }), { quantity: 5, durationMinutes: 30 })).toBe(5);
    expect(goalMetric(makeHabit({ category: "custom" }), { quantity: 5, durationMinutes: 30 })).toBe(30);
  });

  it("reaches levels from summed amounts", () => {
    expect(dayLevel(reading, [r("none", { quantity: 1 })])).toBe("none");
    expect(dayLevel(reading, [r("minimum", { quantity: 2 })])).toBe("minimum");
    expect(dayLevel(reading, [r("minimum", { quantity: 12 }), r("minimum", { quantity: 8 })])).toBe("full");
    expect(dayLevel(coding, [r("minimum", { durationMinutes: 20 }), r("minimum", { durationMinutes: 25 })])).toBe("full");
  });

  it("honours Counts as: Full without amounts, and never credits a note", () => {
    expect(dayLevel(workout, [r("full", { durationMinutes: 30 })])).toBe("full");
    expect(dayLevel(workout, [r("minimum")])).toBe("minimum");
    expect(dayLevel(workout, [r("none", { durationMinutes: 90 })])).toBe("none");
    expect(dayLevel(reading, [r("none", { quantity: 30 })])).toBe("none");
  });

  it("suggests the level the amount reaches, or Min without amounts", () => {
    expect(suggestedCounts(reading, [], { quantity: 1 })).toBe("none");
    expect(suggestedCounts(reading, [], { quantity: 5 })).toBe("minimum");
    expect(suggestedCounts(reading, [r("minimum", { quantity: 15 })], { quantity: 5 })).toBe("full");
    expect(suggestedCounts(reading, [], {})).toBe("minimum");
    expect(suggestedCounts(workout, [], { durationMinutes: 40 })).toBe("minimum");
  });

  it("credits only inside the 7-day window and after the habit existed", () => {
    const h = makeHabit({ createdOn: "2026-11-01" });
    expect(inCreditWindow(h, "2026-12-10", "2026-12-10")).toBe(true);
    expect(inCreditWindow(h, "2026-12-03", "2026-12-10")).toBe(true);
    expect(inCreditWindow(h, "2026-12-02", "2026-12-10")).toBe(false);
    expect(inCreditWindow(h, "2026-12-11", "2026-12-10")).toBe(false);
    expect(inCreditWindow(makeHabit({ createdOn: "2026-12-08" }), "2026-12-07", "2026-12-10")).toBe(false);
  });

  it("sets the day's level on every record inside the window", () => {
    const out = applyDayCredit(reading, [r("minimum", { quantity: 12 }), r("minimum", { quantity: 8 })], "2026-12-09", "2026-12-10");
    expect(out.map((x) => x.credit)).toEqual(["full", "full"]);
  });

  it("outside the window can lower credit but never raise it", () => {
    const old = "2026-11-20";
    const lowered = applyDayCredit(reading, [r("minimum", { quantity: 2, credit: "full" })], old, "2026-12-10");
    expect(lowered[0].credit).toBe("minimum");
    const notRaised = applyDayCredit(reading, [r("minimum", { quantity: 40, credit: "minimum" }), r("minimum", { quantity: 40, credit: "none" })], old, "2026-12-10");
    expect(notRaised.map((x) => x.credit)).toEqual(["minimum", "none"]);
  });
});
