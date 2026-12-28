import { describe, expect, it } from "vitest";
import { addDays, type LocalDate } from "@/lib/dates";
import { dueReviews, isReviewIn, reviewSchedule } from "./review";
import type { ChallengeAttempt } from "./types";

const DAY0 = "2026-12-01";
const day = (n: number) => addDays(DAY0, n);

let n = 0;
function answered(date: LocalDate, ...answers: [id: string, correct: boolean][]): ChallengeAttempt {
  const id = `practice:${n++}`;
  const at = `${date}T12:00:00.000Z`;
  return {
    id, kind: "practice", language: "python", date, startedAt: at, completedAt: at, contentVersion: 1,
    questionIds: answers.map(([q]) => q),
    answers: answers.map(([questionId, correct], i) => ({ questionId, selectedOptionId: "a", correct, answeredAt: `${date}T12:00:0${i}.000Z` })),
  };
}
const dueOn = (attempts: ChallengeAttempt[]) => reviewSchedule(attempts).get("q")?.dueOn;

describe("review schedule", () => {
  it("brings a missed question back the next day, then after 3, 7, 16 and 35 days as it's answered correctly", () => {
    const attempts = [answered(day(0), ["q", false])];
    let today = 0;
    for (const gap of [1, 3, 7, 16, 35]) {
      expect(dueOn(attempts)).toBe(day(today + gap));
      today += gap;
      attempts.push(answered(day(today), ["q", true]));
    }
    expect(dueOn(attempts)).toBeNull(); // learned
  });

  it("checks a question answered correctly the first time after a week, not the next day", () => {
    expect(dueOn([answered(day(0), ["q", true])])).toBe(day(7));
  });

  it("starts over after a miss", () => {
    expect(dueOn([answered(day(0), ["q", true]), answered(day(7), ["q", true]), answered(day(23), ["q", false])])).toBe(day(24));
  });

  it("brings a learned question back if it's missed later", () => {
    const attempts = [answered(day(0), ["q", true]), answered(day(7), ["q", true]), answered(day(23), ["q", true]), answered(day(58), ["q", true])];
    expect(dueOn(attempts)).toBeNull();
    expect(dueOn([...attempts, answered(day(90), ["q", false])])).toBe(day(91));
  });

  it("doesn't count cramming: a correct answer before the due date changes nothing", () => {
    expect(dueOn([answered(day(0), ["q", false]), answered(day(0), ["q", true])])).toBe(day(1));
    expect(dueOn([answered(day(0), ["q", true]), answered(day(2), ["q", true]), answered(day(3), ["q", true])])).toBe(day(7));
  });

  it("counts from the day it was reviewed when that's later than planned", () => {
    expect(dueOn([answered(day(0), ["q", false]), answered(day(10), ["q", true])])).toBe(day(13));
  });

  it("reads attempts in the order they happened, however they're stored", () => {
    const a = answered(day(0), ["q", false]);
    const b = answered(day(1), ["q", true]);
    expect(dueOn([b, a])).toBe(dueOn([a, b]));
  });
});

describe("due reviews", () => {
  it("lists what's due today or earlier: missed questions first, then the most overdue", () => {
    const attempts = [
      answered(day(0), ["early-correct", true]),
      answered(day(1), ["late-correct", true]),
      answered(day(8), ["missed", false]),
      answered(day(9), ["not-due", false]),
    ];
    expect(dueReviews(attempts, day(9))).toEqual(["missed", "early-correct", "late-correct"]);
  });

  it("is empty for someone new", () => {
    expect(dueReviews([], DAY0)).toEqual([]);
  });
});

describe("review label", () => {
  it("marks a question answered on an earlier day, not one that's new or repeated the same day", () => {
    const first = answered(day(0), ["q", false]);
    const again = answered(day(0), ["q", true]);
    const later = answered(day(1), ["q", true], ["fresh", true]);
    const all = [first, again, later];
    expect(isReviewIn(all, later, "q")).toBe(true);
    expect(isReviewIn(all, later, "fresh")).toBe(false);
    expect(isReviewIn(all, first, "q")).toBe(false);
    expect(isReviewIn(all, again, "q")).toBe(false);
  });
});
