import { describe, expect, it } from "vitest";
import {
  addDays,
  diffDays,
  eachDay,
  hourInZone,
  isLocalDate,
  localDateInZone,
  startOfWeek,
  weekdayOf,
} from "./dates";

describe("local dates", () => {
  it("validates real calendar dates only", () => {
    expect(isLocalDate("2026-02-28")).toBe(true);
    expect(isLocalDate("2026-02-29")).toBe(false);
    expect(isLocalDate("2028-02-29")).toBe(true);
    expect(isLocalDate("2026-13-01")).toBe(false);
    expect(isLocalDate("26-01-01")).toBe(false);
  });

  it("adds days across month, year and leap boundaries", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("is unaffected by daylight saving transitions", () => {
    // US DST starts 2026-03-08 and ends 2026-11-01.
    expect(addDays("2026-03-07", 1)).toBe("2026-03-08");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(addDays("2026-10-31", 2)).toBe("2026-11-02");
    expect(diffDays("2026-03-01", "2026-03-31")).toBe(30);
  });

  it("computes weekdays and week starts", () => {
    expect(weekdayOf("2026-11-26")).toBe(4); // Thursday
    expect(startOfWeek("2026-11-26", 1)).toBe("2026-11-23"); // Monday
    expect(startOfWeek("2026-11-26", 0)).toBe("2026-11-22"); // Sunday
    expect(startOfWeek("2026-11-23", 1)).toBe("2026-11-23");
    expect(eachDay("2026-11-23", "2026-11-25")).toEqual(["2026-11-23", "2026-11-24", "2026-11-25"]);
  });

  it("uses the user's timezone, not UTC, for today", () => {
    // 03:30 UTC on Nov 26 is still Nov 25 in New York.
    const instant = new Date("2026-11-26T03:30:00Z");
    expect(localDateInZone("America/New_York", instant)).toBe("2026-11-25");
    expect(localDateInZone("Asia/Tokyo", instant)).toBe("2026-11-26");
    expect(localDateInZone("UTC", instant)).toBe("2026-11-26");
    expect(hourInZone("America/New_York", instant)).toBe(22);
  });

  it("handles the local midnight boundary across a DST change", () => {
    // 2026-03-08 04:59 UTC = 23:59 EST on Mar 7; 05:00 UTC = 00:00 EST on Mar 8 (DST starts at 2am local).
    expect(localDateInZone("America/New_York", new Date("2026-03-08T04:59:00Z"))).toBe("2026-03-07");
    expect(localDateInZone("America/New_York", new Date("2026-03-08T05:00:00Z"))).toBe("2026-03-08");
  });
});
