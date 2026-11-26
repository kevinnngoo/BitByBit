import { describe, expect, it } from "vitest";
import { done, makeHabit } from "@/domain/test-helpers";
import { buildCalendar, intensityFor } from "./calendar-data";

describe("Bit Calendar data", () => {
  const coding = makeHabit({ id: "c", name: "Coding", createdOn: "2026-11-16" });
  const gym = makeHabit({ id: "g", name: "Gym", createdOn: "2026-11-16", schedule: { kind: "weeklyTarget", timesPerWeek: 3 } });

  it("reflects real activity only, with min = 1 bit and full = 2", () => {
    const weeks = buildCalendar({
      state: { completions: [done("c", "2026-11-24", "minimum"), done("g", "2026-11-24", "full"), done("c", "2026-11-25", "full")] },
      habits: [coding, gym],
      today: "2026-11-26",
      weekStartsOn: 1,
      weeks: 2,
    });
    expect(weeks).toHaveLength(2);
    const days = weeks[1].days;
    const tue = days[1];
    expect(tue.date).toBe("2026-11-24");
    expect(tue.bits).toBe(3);
    expect(tue.hasFull).toBe(true);
    expect(tue.entries.map((e) => e.habitName)).toEqual(["Coding", "Gym"]);

    const mon = days[0];
    expect(mon.bits).toBe(0);
    expect(mon.missed).toEqual(["Coding"]); // daily habit missed; flexible gym is never "missed"

    const thu = days[3];
    expect(thu.date).toBe("2026-11-26");
    expect(thu.pending).toEqual(["Coding", "Gym"]);
    expect(days[4].future).toBe(true);
  });

  it("buckets intensity", () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(intensityFor)).toEqual([0, 1, 2, 3, 3, 4, 4]);
  });
});
