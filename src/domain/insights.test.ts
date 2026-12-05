import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/content/bank";
import { insights } from "./insights";
import type { ChallengeAttempt } from "./types";

function attempt(answers: [string, boolean][]): ChallengeAttempt {
  return {
    id: "practice:1",
    kind: "practice",
    date: "2026-12-01",
    language: "java",
    questionIds: answers.map(([id]) => id),
    answers: answers.map(([questionId, correct], i) => ({ questionId, correct, selectedOptionId: "a", answeredAt: `2026-12-01T10:0${i}:00.000Z` })),
    startedAt: "2026-12-01T10:00:00.000Z",
    completedAt: "2026-12-01T10:09:00.000Z",
    contentVersion: 1,
  };
}

describe("insights", () => {
  it("reports accuracy per language and only calls a topic weak with enough evidence", () => {
    const py = QUESTIONS.filter((q) => q.topic === "py-lists").map((q) => q.id);
    const sql = QUESTIONS.filter((q) => q.topic === "sql-null").map((q) => q.id);
    const r = insights(
      [
        attempt([
          [py[0], false],
          [py[1], false],
          [py[2], true],
          [sql[0], false],
          [sql[1], true],
        ]),
      ],
      QUESTIONS,
    );
    expect(r.languages).toEqual([
      { language: "python", answered: 3, correct: 1, accuracy: 1 / 3 },
      { language: "sql", answered: 2, correct: 1, accuracy: 0.5 },
    ]);
    // sql-null has only 2 answers, so it isn't flagged yet.
    expect(r.weakest.map((t) => t.topic)).toEqual(["py-lists"]);
  });

  it("is empty with no answers", () => {
    expect(insights([], QUESTIONS)).toEqual({ languages: [], weakest: [] });
  });
});
