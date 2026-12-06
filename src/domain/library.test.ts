import { describe, expect, it } from "vitest";
import { QUESTIONS, getQuestion, questionsFor } from "@/content/bank";
import { LANGUAGE_IDS } from "@/content/languages";
import { STUDY_PLAN_DESCRIPTIONS } from "@/content/study-plans";
import { topicName } from "@/content/topics";
import { filterQuestions, NO_FILTER, pickFromList, questionRows, studyPlans, type QuestionRow } from "./library";
import { practiceRemaining } from "./plan";
import { skillMapFor } from "./skill-map";
import { completeOnboarding, createInitialState, startPractice, submitAnswer } from "./state";
import { ctxFor } from "./test-helpers";
import type { AppState, ChallengeAttempt } from "./types";

const TODAY = "2026-12-01";

function onboarded(): AppState {
  const ctx = ctxFor(TODAY);
  return completeOnboarding(
    createInitialState(ctx.now, "UTC"),
    { careerGoal: "better-job", learningTopics: [], dailyMinutes: 15, codingSchedule: { kind: "daily" }, extras: [] },
    ctx,
  );
}

function answered(id: string, correct: boolean, at: string): ChallengeAttempt {
  const q = getQuestion(id)!;
  return {
    id: `practice:${at}`,
    kind: "practice",
    date: TODAY,
    language: q.language,
    questionIds: [id],
    answers: [{ questionId: id, selectedOptionId: correct ? q.correctOptionId : "zz", correct, answeredAt: `${TODAY}T${at}.000Z` }],
    startedAt: `${TODAY}T${at}.000Z`,
    completedAt: `${TODAY}T${at}.000Z`,
    contentVersion: 1,
  } as ChallengeAttempt;
}

describe.each(LANGUAGE_IDS)("%s study plans", (language) => {
  const map = skillMapFor(language, []);
  const plans = studyPlans(map, STUDY_PLAN_DESCRIPTIONS[language]);

  it("has one described plan per curriculum group, covering every topic with questions", () => {
    expect(plans.map((p) => p.group)).toEqual(map.groups);
    expect(Object.keys(STUDY_PLAN_DESCRIPTIONS[language]).sort()).toEqual([...map.groups].sort());
    expect(plans.every((p) => p.description.length > 0)).toBe(true);
    expect(plans.reduce((n, p) => n + p.questionCount, 0)).toBe(questionsFor(language).length);
  });

  it("starts every plan not started, at its first topic", () => {
    for (const p of plans) {
      expect(p.status).toBe("not-started");
      expect(p.next?.id).toBe(p.topics[0].id);
    }
  });
});

describe("study plan progress", () => {
  it("moves to in progress once a topic is started", () => {
    const first = QUESTIONS.find((q) => q.topic === "variables")!;
    const plans = studyPlans(skillMapFor("java", [answered(first.id, true, "10:00:00")]), STUDY_PLAN_DESCRIPTIONS.java);
    expect(plans[0].status).toBe("in-progress");
    expect(plans[1].status).toBe("not-started");
  });
});

describe("question list", () => {
  const bank = questionsFor("java");
  const [a, b] = bank;
  const rows = questionRows(bank, [answered(a.id, true, "10:00:00"), answered(b.id, true, "10:01:00"), answered(b.id, false, "10:02:00")]);

  it("marks each question by its latest answer", () => {
    expect(rows.find((r) => r.question.id === a.id)!.status).toBe("correct");
    expect(rows.find((r) => r.question.id === b.id)!.status).toBe("missed");
    expect(rows.filter((r) => r.status === "new")).toHaveLength(bank.length - 2);
  });

  it("filters by topic, difficulty, type and status", () => {
    const two = filterQuestions(rows, { ...NO_FILTER, topics: ["strings", "loops"] }, topicName);
    expect(new Set(two.map((r) => r.question.topic))).toEqual(new Set(["strings", "loops"]));
    expect(filterQuestions(rows, { ...NO_FILTER, difficulties: [3] }, topicName).every((r) => r.question.difficulty === 3)).toBe(true);
    expect(filterQuestions(rows, { ...NO_FILTER, type: "spot_bug" }, topicName).every((r) => r.question.type === "spot_bug")).toBe(true);
    expect(filterQuestions(rows, { ...NO_FILTER, status: "missed" }, topicName).map((r) => r.question.id)).toEqual([b.id]);
    expect(filterQuestions(rows, NO_FILTER, topicName)).toHaveLength(bank.length);
  });

  it("searches prompt, takeaway, topic and code, case-insensitively, requiring every word", () => {
    const hits = filterQuestions(rows, { ...NO_FILTER, query: "HASHMAP" }, topicName);
    expect(hits.length).toBeGreaterThan(0);
    expect(filterQuestions(rows, { ...NO_FILTER, query: "hashmap zzzz-nothing" }, topicName)).toHaveLength(0);
  });

  it("picks missed questions first, then new, then correct", () => {
    const list: QuestionRow[] = [
      { question: bank[0], status: "correct" },
      { question: bank[1], status: "new" },
      { question: bank[2], status: "missed" },
      { question: bank[3], status: "new" },
    ];
    expect(pickFromList(list, 3)).toEqual([bank[2].id, bank[1].id, bank[3].id]);
  });
});

describe("practising picked questions", () => {
  it("starts a practice session with the picked questions in the active language, at most five", () => {
    const s = onboarded();
    const java = questionsFor("java").slice(0, 7).map((q) => q.id);
    const python = questionsFor("python")[0].id;
    const r = startPractice(s, { kind: "pick", questionIds: [java[0], java[0], python, ...java.slice(1)] }, ctxFor(TODAY));
    const attempt = r.state.attempts.find((x) => x.id === r.attemptId)!;
    expect(attempt.id.startsWith("practice:")).toBe(true);
    expect(attempt.kind).toBe("practice");
    expect(attempt.questionIds).toEqual(java.slice(0, 5));
  });

  it("counts toward the free plan's practice sessions and does nothing when no question qualifies", () => {
    let s = onboarded();
    const before = practiceRemaining(s, TODAY, false);
    const r = startPractice(s, { kind: "pick", questionIds: [questionsFor("java")[0].id] }, ctxFor(TODAY));
    s = r.state;
    const q = getQuestion(questionsFor("java")[0].id)!;
    s = submitAnswer(s, r.attemptId!, q.id, q.correctOptionId, ctxFor(TODAY, "12:00:00"));
    expect(practiceRemaining(s, TODAY, false)).toBe(before - 1);
    expect(startPractice(s, { kind: "pick", questionIds: [questionsFor("sql")[0].id] }, ctxFor(TODAY)).attemptId).toBeNull();
  });
});
