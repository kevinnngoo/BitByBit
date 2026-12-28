import { describe, expect, it } from "vitest";
import { questionsFor } from "@/content/bank";
import { LANGUAGE_IDS } from "@/content/languages";
import type { Question } from "@/content/schema";
import { PREREQUISITES } from "@/content/topic-graph";
import { TOPICS_BY_LANGUAGE } from "@/content/topics";
import { addDays } from "@/lib/dates";
import { selectQuestions, unlockedDifficulty, type SelectionInput } from "./selection";
import type { ChallengeAttempt } from "./types";

const DAY0 = "2026-12-01";
const day = (n: number) => addDays(DAY0, n);

const q = (id: string, topic: string, difficulty: 1 | 2 | 3) => ({ id, topic, difficulty, language: "python" }) as Question;
/** Three topics in a row; each has 3 easy, 3 medium and 1 tricky question. */
const BANK = ["one", "two", "three"].flatMap((t) => [1, 2, 3, 4, 5, 6, 7].map((i) => q(`${t}-${i}`, t, i <= 3 ? 1 : i <= 6 ? 2 : 3)));
const byId = new Map(BANK.map((x) => [x.id, x]));
const PREREQS = { one: [], two: ["one"], three: ["two"] };

let n = 0;
function attempt(date: string, answers: [string, boolean][]): ChallengeAttempt {
  const at = `${date}T12:00:00.000Z`;
  return {
    id: `practice:${n++}`, kind: "practice", language: "python", date, startedAt: at, completedAt: at, contentVersion: 1,
    questionIds: answers.map(([id]) => id),
    answers: answers.map(([questionId, correct], i) => ({ questionId, selectedOptionId: "a", correct, answeredAt: `${date}T12:00:0${i}.000Z` })),
  };
}
const right = (date: string, ...ids: string[]) => attempt(date, ids.map((id) => [id, true]));
const wrong = (date: string, ...ids: string[]) => attempt(date, ids.map((id) => [id, false]));
const pick = (over: Partial<SelectionInput> = {}) =>
  selectQuestions({ bank: BANK, topicOrder: ["one", "two", "three"], prerequisites: PREREQS, topics: ["one", "two", "three"], attempts: [], today: DAY0, seed: "s", count: 5, ...over });

describe("unlocked difficulty", () => {
  it("starts at easy, and opens medium after two easy questions and tricky after three medium ones", () => {
    const level = (attempts: ChallengeAttempt[]) => unlockedDifficulty(BANK, attempts).get("one");
    expect(level([])).toBe(1);
    expect(level([right(DAY0, "one-1")])).toBe(1);
    expect(level([right(DAY0, "one-1", "one-2")])).toBe(2);
    expect(level([right(DAY0, "one-1", "one-2", "one-4", "one-5", "one-6")])).toBe(3);
  });

  it("goes by the latest answer, so a miss can take it back", () => {
    expect(unlockedDifficulty(BANK, [right(DAY0, "one-1", "one-2"), wrong(day(1), "one-2")]).get("one")).toBe(1);
  });

  it("never locks a topic that has too few easy questions to pass", () => {
    const bank = [q("a", "t", 1), q("b", "t", 2), q("c", "u", 2)];
    expect(unlockedDifficulty(bank, []).get("u")).toBe(2);
    expect(unlockedDifficulty(bank, [right(DAY0, "a")]).get("t")).toBe(2);
  });
});

describe("daily selection", () => {
  it("gives a beginner only easy questions, from the first topics on", () => {
    const picked = pick().map((id) => byId.get(id)!);
    expect(picked).toHaveLength(5);
    expect(picked.every((x) => x.difficulty === 1)).toBe(true);
    expect(picked.filter((x) => x.topic === "one")).toHaveLength(2);
    expect(picked.filter((x) => x.topic === "two")).toHaveLength(2);
  });

  it("offers medium questions in a topic once its easy ones go well", () => {
    const attempts = [right(DAY0, "one-1", "one-2", "one-3")];
    const picked = pick({ attempts, today: day(1), topics: ["one"] }).map((id) => byId.get(id)!);
    expect(picked.filter((x) => x.topic === "one" && x.difficulty === 2).length).toBeGreaterThan(0);
    expect(picked.some((x) => x.difficulty === 3)).toBe(false);
  });

  it("starts people who want everything mixed at medium", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 20; i++) pick({ topics: [], seed: `s${i}` }).forEach((id) => seen.add(byId.get(id)!.difficulty));
    expect([...seen].sort()).toEqual([1, 2]);
  });

  it("includes at most two due reviews, missed ones first", () => {
    const attempts = [right(DAY0, "one-1", "one-2"), wrong(day(6), "one-3", "two-1", "two-2")];
    const picked = pick({ attempts, today: day(7) });
    const reviews = picked.filter((id) => ["one-1", "one-2", "one-3", "two-1", "two-2"].includes(id));
    expect(reviews).toHaveLength(2);
    expect(reviews.every((id) => ["one-3", "two-1", "two-2"].includes(id))).toBe(true);
  });

  it("opens the next topic instead of repeating a question before it's due", () => {
    const attempts = [right(DAY0, ...BANK.filter((x) => x.topic === "one").map((x) => x.id))];
    const picked = pick({ attempts, today: day(1), topics: ["one"] }).map((id) => byId.get(id)!);
    expect(picked.every((x) => x.topic !== "one")).toBe(true);
    expect(picked.filter((x) => x.topic === "two")).toHaveLength(3); // all of its easy ones, before the topic after it
  });

  it("stays on the requested topics when asked, even if that means repeating", () => {
    const attempts = [right(DAY0, ...BANK.filter((x) => x.topic === "one").map((x) => x.id))];
    const picked = pick({ attempts, today: day(1), topics: ["one"], stayOnTopics: true });
    expect(picked.every((id) => byId.get(id)!.topic === "one")).toBe(true);
  });

  it("repeats the questions seen longest ago once everything has been answered", () => {
    const attempts = [right(day(1), ...BANK.slice(5).map((x) => x.id)), right(day(0), ...BANK.slice(0, 5).map((x) => x.id))];
    expect(pick({ attempts, today: day(2), topics: [] }).sort()).toEqual(BANK.slice(0, 5).map((x) => x.id).sort());
  });

  it("returns five different questions, the same ones for the same day", () => {
    expect(new Set(pick()).size).toBe(5);
    expect(pick()).toEqual(pick());
  });

  it("skips past answers to questions that no longer exist", () => {
    expect(pick({ attempts: [wrong(DAY0, "removed")], today: day(1) })).not.toContain("removed");
  });
});

describe("a month with the real bank", () => {
  /** Plays `days` dailies, answering correctly unless `miss` says otherwise, and reports early repeats. */
  function play(language: (typeof LANGUAGE_IDS)[number], topics: string[], days: number, miss: (i: number) => boolean) {
    const bank = questionsFor(language);
    const at = new Map(bank.map((x) => [x.id, x]));
    const attempts: ChallengeAttempt[] = [];
    const seen = new Set<string>();
    const firstDays: Question[] = [];
    let i = 0;
    for (let d = 0; d < days; d++) {
      const ids = selectQuestions({ bank, topicOrder: TOPICS_BY_LANGUAGE[language].map((t) => t.id), prerequisites: PREREQUISITES[language], topics, attempts, today: day(d), seed: `daily:${language}:${day(d)}`, count: 5 });
      expect(new Set(ids).size).toBe(5);
      expect(ids.filter((id) => seen.has(id)).length, `${language} day ${d + 1}: repeats`).toBeLessThanOrEqual(2);
      if (d < 3) firstDays.push(...ids.map((id) => at.get(id)!));
      ids.forEach((id) => seen.add(id));
      attempts.push(attempt(day(d), ids.map((id) => [id, !miss(i++)])));
    }
    return firstDays;
  }

  it.each(["python", "javascript", "sql"] as const)("%s: a beginner gets easy questions for three days, and no forced repeats for two weeks", (language) => {
    const first = TOPICS_BY_LANGUAGE[language].slice(0, 3).map((t) => t.id);
    const firstDays = play(language, first, 14, (i) => i % 5 === 4);
    expect(firstDays.filter((x) => x.difficulty === 3)).toEqual([]);
    expect(firstDays.slice(0, 5).every((x) => x.difficulty === 1)).toBe(true);
  });
});
