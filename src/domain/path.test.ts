import { describe, expect, it } from "vitest";
import { QUESTIONS, getQuestion } from "@/content/bank";
import { JAVA_TOPICS } from "@/content/java-topics";
import { learningPath, lessonQuestions, lessonTopicOf } from "./path";
import { completeOnboarding, createInitialState, startPractice, submitAnswer } from "./state";
import { ctxFor } from "./test-helpers";
import { computeXp, XP_RULES } from "./xp";
import type { AppState } from "./types";

const TODAY = "2026-12-01";

function onboarded(): AppState {
  const ctx = ctxFor(TODAY);
  return completeOnboarding(
    createInitialState(ctx.now, "UTC"),
    { careerGoal: "better-job", learningTopics: [], dailyMinutes: 15, codingSchedule: { kind: "daily" }, extras: [] },
    ctx,
  );
}

function runLesson(state: AppState, topic: string, correct: (qid: string) => boolean, today = TODAY): { state: AppState; ids: string[] } {
  let id: string | null = null;
  const r = startPractice(state, { kind: "lesson", topic }, ctxFor(today));
  id = r.attemptId!;
  let s = r.state;
  const ids = s.attempts.find((a) => a.id === id)!.questionIds;
  ids.forEach((qid, i) => {
    const q = getQuestion(qid)!;
    const wrong = q.options.find((o) => o.id !== q.correctOptionId)!.id;
    s = submitAnswer(s, id!, qid, correct(qid) ? q.correctOptionId : wrong, ctxFor(today, `12:0${i}:00`));
  });
  return { state: s, ids };
}

describe("learning path", () => {
  it("starts with every skill new and the first topic suggested", () => {
    const path = learningPath(JAVA_TOPICS, QUESTIONS, []);
    expect(path.masteredSkills).toBe(0);
    expect(path.current?.topic.id).toBe("variables");
    expect(path.units.map((u) => u.group)).toEqual(["Fundamentals", "Object-oriented", "Core library", "Engineering"]);
    expect(path.units.flatMap((u) => u.skills).every((s) => s.status === "new")).toBe(true);
  });

  it("lessons stay within one topic and never repeat a question", () => {
    const s = onboarded();
    const r = startPractice(s, { kind: "lesson", topic: "operators" }, ctxFor(TODAY));
    const attempt = r.state.attempts.find((a) => a.id === r.attemptId)!;
    expect(lessonTopicOf(attempt.id)).toBe("operators");
    expect(attempt.kind).toBe("practice");
    const total = QUESTIONS.filter((q) => q.topic === "operators").length;
    expect(attempt.questionIds).toHaveLength(Math.min(5, total));
    expect(new Set(attempt.questionIds).size).toBe(attempt.questionIds.length);
    expect(attempt.questionIds.every((id) => getQuestion(id)!.topic === "operators")).toBe(true);
  });

  it("masters a skill once every question's latest answer is correct, then moves the suggestion on", () => {
    let s = onboarded();
    const total = QUESTIONS.filter((q) => q.topic === "variables").length;
    // First lesson: one miss.
    let missed: string | null = null;
    ({ state: s } = runLesson(s, "variables", (qid) => {
      if (missed === null) {
        missed = qid;
        return false;
      }
      return true;
    }));
    let path = learningPath(JAVA_TOPICS, QUESTIONS, s.attempts);
    let skill = path.units[0].skills[0];
    expect(skill.status).toBe("started");
    expect(path.current?.topic.id).toBe("variables");

    // Keep going until done; unseen questions come first, then the miss.
    for (let i = 0; i < 5 && skill.status !== "mastered"; i++) {
      const r = runLesson(s, "variables", () => true);
      s = r.state;
      if (skill.seen < total) expect(r.ids.some((id) => !s.attempts.slice(0, -1).some((a) => a.answers.some((x) => x.questionId === id)))).toBe(true);
      path = learningPath(JAVA_TOPICS, QUESTIONS, s.attempts);
      skill = path.units[0].skills[0];
    }
    expect(skill.status).toBe("mastered");
    expect(skill.mastered).toBe(total);
    expect(path.current?.topic.id).toBe("operators");
    expect(path.units[0].mastered).toBe(1);
  });

  it("puts never-seen questions before mistakes, and mistakes before correct ones", () => {
    const topicQs = QUESTIONS.filter((q) => q.topic === "strings");
    const [a, b] = topicQs;
    const attempts = [
      {
        id: "practice:x",
        kind: "practice" as const,
        date: TODAY,
        language: "java" as const,
        questionIds: [a.id, b.id],
        answers: [
          { questionId: a.id, selectedOptionId: a.correctOptionId, correct: true, answeredAt: `${TODAY}T10:00:00.000Z` },
          { questionId: b.id, selectedOptionId: "zz", correct: false, answeredAt: `${TODAY}T10:01:00.000Z` },
        ],
        startedAt: `${TODAY}T10:00:00.000Z`,
        completedAt: `${TODAY}T10:01:00.000Z`,
        contentVersion: 1,
      },
    ];
    const picked = lessonQuestions({ bank: QUESTIONS, topic: "strings", attempts, seed: "s", count: topicQs.length });
    expect(picked.at(-1)).toBe(a.id);
    expect(picked.at(-2)).toBe(b.id);
  });

  it("lessons earn practice XP under the existing daily cap", () => {
    let s = onboarded();
    for (let i = 0; i < 3; i++) s = runLesson(s, "loops", () => true).state;
    expect(computeXp(s).practice).toBe(XP_RULES.practiceSession * XP_RULES.practiceSessionsPerDay);
  });
});
