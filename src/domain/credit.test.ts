import { describe, expect, it } from "vitest";
import { indexCompletions, levelOn } from "./completions";
import { effectiveCompletions } from "./credit";
import { createInitialState } from "./state";
import { done, makeHabit } from "./test-helpers";
import type { AppState, CodingSession, HabitEntry } from "./types";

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
