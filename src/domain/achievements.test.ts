import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/content/bank";
import { computeAchievements, weeklyRecap } from "./achievements";
import { indexCompletions } from "./completions";
import { createInitialState } from "./state";
import { done, makeHabit } from "./test-helpers";
import type { AppState, Completion } from "./types";

function stateWith(completions: Completion[], habits = [makeHabit({ createdOn: "2026-11-02" })]): AppState {
  return { ...createInitialState("2026-11-02T00:00:00.000Z", "UTC"), habits, completions };
}
const ctx = (s: AppState, today: string) => ({ index: indexCompletions(s.completions), today, weekStartsOn: 1 as const });
const earned = (s: AppState, today: string) =>
  computeAchievements(s, ctx(s, today), QUESTIONS).filter((a) => a.earned).map((a) => a.id);

describe("achievements", () => {
  it("starts with nothing earned and no fake progress", () => {
    const s = stateWith([]);
    const list = computeAchievements(s, ctx(s, "2026-11-25"), QUESTIONS);
    expect(list.filter((a) => a.earned)).toEqual([]);
    expect(list.find((a) => a.id === "seven-planned")?.progress).toEqual({ current: 0, target: 7 });
  });

  it("awards a full week only after the week ends with every planned day done", () => {
    const week = ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22"];
    const s = stateWith(week.map((d) => done("h1", d)));
    expect(earned(s, "2026-11-22")).not.toContain("first-week"); // still in progress
    expect(earned(s, "2026-11-23")).toEqual(expect.arrayContaining(["first-bit", "seven-planned", "first-week"]));
  });

  it("recognizes coming back right after a miss", () => {
    const habit = [makeHabit({ createdOn: "2026-11-20" })];
    const s = stateWith([done("h1", "2026-11-20"), done("h1", "2026-11-22")], habit); // missed the 21st, came back
    expect(earned(s, "2026-11-23")).toContain("comeback");
    const s2 = stateWith([done("h1", "2026-11-20"), done("h1", "2026-11-21")], habit); // no miss yet
    expect(earned(s2, "2026-11-22")).not.toContain("comeback");
  });

  it("doesn't count optional bonus days toward planned completions", () => {
    const habit = makeHabit({ createdOn: "2026-11-02", schedule: { kind: "weekdays", days: [1] } });
    const s = stateWith(["2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22", "2026-11-24"].map((d) => done("h1", d)), [habit]);
    const seven = computeAchievements(s, ctx(s, "2026-11-25"), QUESTIONS).find((a) => a.id === "seven-planned")!;
    expect(seven.earned).toBe(false);
    expect(seven.progress?.current).toBe(0);
  });
});

describe("weekly recap", () => {
  it("compares this week with last week, capping extra activity", () => {
    const habit = makeHabit({ createdOn: "2026-11-02", schedule: { kind: "weeklyTarget", timesPerWeek: 2 } });
    const s = stateWith(["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-24"].map((d) => done("h1", d)), [habit]);
    expect(weeklyRecap(s, ctx(s, "2026-11-25"))).toEqual({ thisWeek: { done: 1, planned: 2 }, lastWeek: { done: 2, planned: 2 } });
  });
});
