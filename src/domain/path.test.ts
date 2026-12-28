import { describe, expect, it } from "vitest";
import { QUESTIONS, getQuestion } from "@/content/bank";
import { learningPath, lessonQuestions, lessonTopicOf } from "./path";
import { skillMapFor } from "./skill-map";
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
    const path = learningPath(skillMapFor("java", []));
    expect(path.strongSkills).toBe(0);
    expect(path.current?.id).toBe("variables");
    expect(path.units.map((u) => u.group)).toEqual(["Fundamentals", "Object-oriented", "Core library", "Engineering"]);
    expect(path.units.flatMap((u) => u.skills).every((s) => s.standing === "new")).toBe(true);
  });

  it("uses the skill map's standings and suggestion, so the two screens agree", () => {
    let s = onboarded();
    ({ state: s } = runLesson(s, "variables", () => true));
    ({ state: s } = runLesson(s, "variables", () => true));
    const map = skillMapFor("java", s.attempts);
    const path = learningPath(map);
    for (const skill of path.units.flatMap((u) => u.skills)) {
      expect(skill.standing).toBe(map.nodes.find((n) => n.id === skill.id)!.standing);
    }
    expect(path.current?.id ?? null).toBe(map.suggestedId);
    expect(path.strongSkills).toBe(map.nodes.filter((n) => n.standing === "strong").length);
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

  it("makes a skill strong from enough correct answers, then moves the suggestion on", () => {
    let s = onboarded();
    ({ state: s } = runLesson(s, "variables", (qid) => qid.length < 0)); // all wrong
    let path = learningPath(skillMapFor("java", s.attempts));
    let skill = path.units[0].skills[0];
    expect(skill.standing).toBe("learning");
    expect(path.current?.id).toBe("variables");

    for (let i = 0; i < 3 && skill.standing !== "strong"; i++) {
      ({ state: s } = runLesson(s, "variables", () => true));
      path = learningPath(skillMapFor("java", s.attempts));
      skill = path.units[0].skills[0];
    }
    expect(skill.standing).toBe("strong");
    expect(path.current?.id).toBe("operators");
    expect(path.units[0].strong).toBe(1);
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

  it("starts a new topic with its easy questions", () => {
    const topic = "js-functions";
    for (const seed of ["a", "b", "c", "d", "e"]) {
      const picked = lessonQuestions({ bank: QUESTIONS, topic, attempts: [], seed }).map((id) => getQuestion(id)!.difficulty);
      expect(picked).toEqual([1, 1, 1, 1, 1]);
    }
  });

  it("lessons earn practice XP under the existing daily cap", () => {
    let s = onboarded();
    for (let i = 0; i < 3; i++) s = runLesson(s, "loops", () => true).state;
    expect(computeXp(s).practice).toBe(XP_RULES.practiceSession * XP_RULES.practiceSessionsPerDay);
  });
});
