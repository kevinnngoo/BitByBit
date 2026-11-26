import { describe, expect, it } from "vitest";
import { indexCompletions, upsertCompletion, levelOn, dedupeCompletions } from "./completions";
import { consistency, dayStatus, streakInfo, weekProgress, type ProgressContext } from "./progress";
import { describeSchedule, scheduleOn, withScheduleChange } from "./schedule";
import { done, makeHabit, newId } from "./test-helpers";
import type { Completion } from "./types";

// Weeks start Monday. 2026-11-02 and 2026-11-23 are Mondays.
const ctx = (completions: Completion[], today: string): ProgressContext => ({
  index: indexCompletions(completions),
  today,
  weekStartsOn: 1,
});

describe("completions", () => {
  it("upgrades minimum to full in place without duplicating", () => {
    let list: Completion[] = [];
    const base = { habitId: "h1", date: "2026-11-25", source: "manual" as const, now: "t", newId };
    list = upsertCompletion(list, { ...base, level: "minimum" });
    list = upsertCompletion(list, { ...base, level: "full" });
    list = upsertCompletion(list, { ...base, level: "full" });
    expect(list).toHaveLength(1);
    expect(list[0].level).toBe("full");
  });

  it("takes the best level across sources", () => {
    const list = [done("h1", "2026-11-25", "minimum", "challenge"), done("h1", "2026-11-25", "full", "session")];
    expect(levelOn(indexCompletions(list), "h1", "2026-11-25")).toBe("full");
  });

  it("removes only the targeted source", () => {
    let list = [done("h1", "2026-11-25", "minimum", "challenge"), done("h1", "2026-11-25", "full", "manual")];
    list = upsertCompletion(list, { habitId: "h1", date: "2026-11-25", source: "manual", level: null, now: "t", newId });
    expect(list).toHaveLength(1);
    expect(levelOn(indexCompletions(list), "h1", "2026-11-25")).toBe("minimum");
  });

  it("dedupes corrupted duplicates keeping the best level", () => {
    const a = done("h1", "2026-11-25", "minimum");
    const b = { ...done("h1", "2026-11-25", "full"), id: "other" };
    expect(dedupeCompletions([a, b])).toEqual([b]);
  });
});

describe("day status", () => {
  const daily = makeHabit();
  const weekdays = makeHabit({ schedule: { kind: "weekdays", days: [1, 3, 5] } }); // Mon/Wed/Fri
  const threeAWeek = makeHabit({ schedule: { kind: "weeklyTarget", timesPerWeek: 3 } });

  it("distinguishes pending today from missed in the past", () => {
    const c = ctx([], "2026-11-25");
    expect(dayStatus(daily, "2026-11-25", c).state).toBe("pending");
    expect(dayStatus(daily, "2026-11-24", c).state).toBe("missed");
    expect(dayStatus(daily, "2026-11-01", c).state).toBe("inactive");
  });

  it("treats unscheduled days as rest, and activity on them as optional", () => {
    const c = ctx([done("h1", "2026-11-24")], "2026-11-26"); // Tue is unscheduled
    expect(dayStatus(weekdays, "2026-11-23", c).state).toBe("missed"); // Mon
    expect(dayStatus(weekdays, "2026-11-24", c)).toEqual({ state: "minimum", level: "minimum", optional: true });
    expect(dayStatus(weekdays, "2026-11-26", c).state).toBe("rest"); // Thu
  });

  it("never marks flexible-schedule days as missed", () => {
    const c = ctx([done("h1", "2026-11-23"), done("h1", "2026-11-24", "full")], "2026-11-26");
    expect(dayStatus(threeAWeek, "2026-11-25", c).state).toBe("open");
    expect(dayStatus(threeAWeek, "2026-11-26", c).state).toBe("pending");
  });

  it("makes remaining days rest once the weekly target is met", () => {
    const c = ctx(["2026-11-23", "2026-11-24", "2026-11-25"].map((d) => done("h1", d)), "2026-11-26");
    expect(dayStatus(threeAWeek, "2026-11-26", c).state).toBe("rest");
    expect(dayStatus(threeAWeek, "2026-11-29", c).state).toBe("rest");
  });
});

describe("streaks", () => {
  it("counts consecutive scheduled days and doesn't break on an unfinished today", () => {
    const habit = makeHabit();
    const comps = ["2026-11-22", "2026-11-23", "2026-11-24"].map((d) => done("h1", d));
    expect(streakInfo(habit, ctx(comps, "2026-11-25"))).toMatchObject({ current: 3, longest: 3, unit: "day", missedLast: false });
  });

  it("breaks on a missed scheduled day and flags it for recovery", () => {
    const habit = makeHabit();
    const comps = ["2026-11-20", "2026-11-21", "2026-11-23"].map((d) => done("h1", d));
    const s = streakInfo(habit, ctx(comps, "2026-11-25"));
    expect(s.current).toBe(0);
    expect(s.missedLast).toBe(true);
    expect(s.longest).toBe(2);
  });

  it("skips unscheduled days instead of breaking", () => {
    const habit = makeHabit({ schedule: { kind: "weekdays", days: [1, 3, 5] } });
    // Fri 20, Mon 23, Wed 25 completed; weekend and Tue/Thu unscheduled.
    const comps = ["2026-11-20", "2026-11-23", "2026-11-25"].map((d) => done("h1", d));
    expect(streakInfo(habit, ctx(comps, "2026-11-26")).current).toBe(3);
  });

  it("counts weeks for weekly targets and keeps an in-progress week from breaking it", () => {
    const habit = makeHabit({ schedule: { kind: "weeklyTarget", timesPerWeek: 2 } });
    const comps = [
      "2026-11-03", "2026-11-05", // week of Nov 2
      "2026-11-10", "2026-11-14", // week of Nov 9
      "2026-11-16", "2026-11-17", // week of Nov 16
      "2026-11-24", //               current week: 1 of 2
    ].map((d) => done("h1", d));
    expect(streakInfo(habit, ctx(comps, "2026-11-26"))).toMatchObject({ current: 3, longest: 3, unit: "week" });
  });

  it("breaks a weekly streak when a past week fell short", () => {
    const habit = makeHabit({ schedule: { kind: "weeklyTarget", timesPerWeek: 2 } });
    const comps = ["2026-11-03", "2026-11-05", "2026-11-10", "2026-11-17", "2026-11-18"].map((d) => done("h1", d));
    const s = streakInfo(habit, ctx(comps, "2026-11-26"));
    expect(s.current).toBe(1);
    expect(s.longest).toBe(1);
  });
});

describe("consistency", () => {
  it("doesn't penalize an unfinished today", () => {
    const habit = makeHabit({ createdOn: "2026-11-23" });
    const comps = ["2026-11-23", "2026-11-24"].map((d) => done("h1", d));
    expect(consistency(habit, ctx(comps, "2026-11-25"))).toEqual({ credited: 2, opportunities: 2, ratio: 1 });
  });

  it("counts misses on fixed schedules but ignores rest days", () => {
    const habit = makeHabit({ createdOn: "2026-11-23", schedule: { kind: "weekdays", days: [1, 3, 5] } });
    // Mon done, Tue optional (ignored), Wed missed; today Thu (rest).
    const comps = [done("h1", "2026-11-23"), done("h1", "2026-11-24")];
    expect(consistency(habit, ctx(comps, "2026-11-26"))).toEqual({ credited: 1, opportunities: 2, ratio: 0.5 });
  });

  it("caps weekly-target credit and doesn't count the current week against you", () => {
    const habit = makeHabit({ createdOn: "2026-11-16", schedule: { kind: "weeklyTarget", timesPerWeek: 3 } });
    const comps = [
      // last week: 5 sessions, capped at 3
      ...["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20"].map((d) => done("h1", d)),
      // this week: 1 so far
      done("h1", "2026-11-23"),
    ];
    expect(consistency(habit, ctx(comps, "2026-11-25"))).toEqual({ credited: 4, opportunities: 4, ratio: 1 });
  });

  it("returns null when there's nothing to measure yet", () => {
    const habit = makeHabit({ createdOn: "2026-11-25" });
    expect(consistency(habit, ctx([], "2026-11-25")).ratio).toBeNull();
  });
});

describe("schedule history", () => {
  it("judges past days by the schedule that applied then", () => {
    let habit = makeHabit({ createdOn: "2026-11-02" });
    habit = {
      ...habit,
      scheduleHistory: withScheduleChange(habit.scheduleHistory, { kind: "weekdays", days: [1] }, "2026-11-23"),
    };
    expect(scheduleOn(habit, "2026-11-20")).toEqual({ kind: "daily" });
    expect(scheduleOn(habit, "2026-11-24")).toEqual({ kind: "weekdays", days: [1] });

    // Fri Nov 20 was scheduled under the old daily schedule, so it's still a miss.
    const c = ctx([], "2026-11-26");
    expect(dayStatus(habit, "2026-11-20", c).state).toBe("missed");
    // Tue Nov 24 is a rest day under the new schedule.
    expect(dayStatus(habit, "2026-11-24", c).state).toBe("rest");
  });

  it("replaces a same-day edit instead of stacking entries", () => {
    const h = withScheduleChange(
      withScheduleChange([{ effectiveFrom: "2026-11-02", schedule: { kind: "daily" } }], { kind: "weekdays", days: [1] }, "2026-11-25"),
      { kind: "weeklyTarget", timesPerWeek: 2 },
      "2026-11-25",
    );
    expect(h).toHaveLength(2);
    expect(h[1].schedule).toEqual({ kind: "weeklyTarget", timesPerWeek: 2 });
  });

  it("describes schedules in plain words", () => {
    expect(describeSchedule({ kind: "weekdays", days: [5, 1, 3] })).toBe("Mon, Wed, Fri");
    expect(describeSchedule({ kind: "weekdays", days: [1, 2, 3, 4, 5] })).toBe("Weekdays");
    expect(describeSchedule({ kind: "weeklyTarget", timesPerWeek: 3 })).toBe("3× a week, any days");
  });
});

describe("week progress", () => {
  it("reports done vs target for flexible and fixed schedules", () => {
    const flex = makeHabit({ schedule: { kind: "weeklyTarget", timesPerWeek: 3 } });
    const c = ctx([done("h1", "2026-11-23"), done("h1", "2026-11-25")], "2026-11-26");
    expect(weekProgress(flex, c)).toMatchObject({ done: 2, target: 3 });
    const fixed = makeHabit({ schedule: { kind: "weekdays", days: [1, 3, 5] } });
    expect(weekProgress(fixed, c)).toMatchObject({ done: 2, target: 3 });
  });
});
