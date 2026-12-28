import { describe, expect, it } from "vitest";
import { effectiveCompletions } from "./credit";
import { QUESTIONS, getQuestion } from "@/content/bank";
import { ALL_TOPICS } from "@/content/topics";
import { addDays } from "@/lib/dates";
import { attemptScore, mistakeQuestionIds, optionOrder, topicPerformance } from "./challenge";
import { selectQuestions } from "./selection";
import { indexCompletions, levelOn } from "./completions";
import {
  addSession,
  codingHabit,
  completeOnboarding,
  createInitialState,
  dailyAttempt,
  deleteSession,
  setManualCompletion,
  startDailyChallenge,
  startPractice,
  submitAnswer,
  type OnboardingAnswers,
} from "./state";
import { ctxFor } from "./test-helpers";
import { computeXp, levelInfo, XP_RULES } from "./xp";
import type { AppState } from "./types";

const TODAY = "2026-11-25";
const CURRICULUM = { bank: QUESTIONS, topicOrder: ALL_TOPICS.map((t) => t.id), prerequisites: {} };
const answers: OnboardingAnswers = {
  careerGoal: "better-job",
  learningTopics: [],
  dailyMinutes: 45,
  codingSchedule: { kind: "weeklyTarget", timesPerWeek: 5 },
  extras: ["fitness", "reading"],
};

function onboarded(today = TODAY): AppState {
  const ctx = ctxFor(today);
  return completeOnboarding(createInitialState(ctx.now, "America/New_York"), answers, ctx);
}

/** Answer every question in an attempt, getting `correctCount` right. */
function finish(state: AppState, attemptId: string, today: string, correctCount: number): AppState {
  const attempt = state.attempts.find((a) => a.id === attemptId)!;
  attempt.questionIds.forEach((qid, i) => {
    const q = getQuestion(qid)!;
    const wrong = q.options.find((o) => o.id !== q.correctOptionId)!.id;
    state = submitAnswer(state, attemptId, qid, i < correctCount ? q.correctOptionId : wrong, ctxFor(today, `12:0${i}:00`));
  });
  return state;
}

describe("onboarding", () => {
  it("creates a coding habit plus optional example habits, with no fake history", () => {
    const s = onboarded();
    expect(s.profile.onboardingCompleted).toBe(true);
    expect(s.habits.map((h) => h.name)).toEqual(["Coding", "Workout", "Reading"]);
    expect(codingHabit(s)?.fullGoal?.amount).toBe(45);
    expect(s.habits.filter((h) => h.isExample).length).toBe(2);
    expect(s.completions).toHaveLength(0);
    expect(computeXp(s).total).toBe(0);
  });
});

describe("daily challenge", () => {
  it("is the core journey: 5 questions → coding minimum → XP", () => {
    let s = startDailyChallenge(onboarded(), ctxFor(TODAY));
    const attempt = dailyAttempt(s, TODAY)!;
    expect(attempt.questionIds).toHaveLength(5);
    expect(new Set(attempt.questionIds).size).toBe(5);

    s = finish(s, attempt.id, TODAY, 3);
    const done = dailyAttempt(s, TODAY)!;
    expect(done.completedAt).toBeDefined();
    expect(attemptScore(done)).toEqual({ correct: 3, total: 5 });

    const coding = codingHabit(s)!;
    expect(levelOn(indexCompletions(effectiveCompletions(s)), coding.id, TODAY)).toBe("minimum");
    expect(computeXp(s)).toMatchObject({
      challenges: XP_RULES.dailyChallengeComplete + 3 * XP_RULES.perCorrectAnswer,
      habits: XP_RULES.habitMinimum,
    });
  });

  it("can't be restarted or re-rewarded on the same day", () => {
    let s = startDailyChallenge(onboarded(), ctxFor(TODAY));
    const id = dailyAttempt(s, TODAY)!.id;
    s = finish(s, id, TODAY, 5);
    const xp = computeXp(s).total;

    s = startDailyChallenge(s, ctxFor(TODAY, "18:00:00"));
    s = finish(s, id, TODAY, 0); // answering again is ignored
    expect(s.attempts.filter((a) => a.kind === "daily")).toHaveLength(1);
    expect(attemptScore(dailyAttempt(s, TODAY)!).correct).toBe(5);
    expect(computeXp(s).total).toBe(xp);
  });

  it("ignores a second answer to the same question", () => {
    let s = startDailyChallenge(onboarded(), ctxFor(TODAY));
    const a = dailyAttempt(s, TODAY)!;
    const q = getQuestion(a.questionIds[0])!;
    const wrong = q.options.find((o) => o.id !== q.correctOptionId)!.id;
    s = submitAnswer(s, a.id, q.id, wrong, ctxFor(TODAY));
    s = submitAnswer(s, a.id, q.id, q.correctOptionId, ctxFor(TODAY));
    expect(dailyAttempt(s, TODAY)!.answers).toEqual([expect.objectContaining({ correct: false })]);
  });

  it("gives a new set the next day and resurfaces a recent mistake", () => {
    let s = startDailyChallenge(onboarded(), ctxFor(TODAY));
    const first = dailyAttempt(s, TODAY)!;
    s = finish(s, first.id, TODAY, 4); // last question is wrong
    const missed = first.questionIds[4];
    expect(mistakeQuestionIds(s.attempts)).toEqual([missed]);

    const tomorrow = addDays(TODAY, 1);
    s = startDailyChallenge(s, ctxFor(tomorrow));
    const second = dailyAttempt(s, tomorrow)!;
    expect(second.questionIds).toContain(missed);
    const repeats = second.questionIds.filter((id) => first.questionIds.includes(id));
    expect(repeats).toEqual([missed]);
  });

  it("fills a narrow topic first before topping up from others", () => {
    const counts = new Map<string, number>();
    for (const q of QUESTIONS) counts.set(q.topic, (counts.get(q.topic) ?? 0) + 1);
    const [topic, n] = [...counts].sort((a, b) => a[1] - b[1])[0];
    expect(n).toBeLessThan(5);
    const ids = selectQuestions({ ...CURRICULUM, stayOnTopics: true, topics: [topic], attempts: [], today: TODAY, seed: "y", count: 5, maxPerTopic: 5 });
    expect(ids).toHaveLength(5);
    expect(ids.filter((id) => getQuestion(id)!.topic === topic)).toHaveLength(n);
  });

  it("prefers the user's chosen topics", () => {
    const ids = selectQuestions({ ...CURRICULUM, stayOnTopics: true, topics: ["loops", "strings"], attempts: [], today: TODAY, seed: "x", count: 5, maxPerTopic: 5 });
    for (const id of ids) expect(["loops", "strings"]).toContain(getQuestion(id)!.topic);
  });

  it("is deterministic per seed and keeps option order stable", () => {
    const args = { ...CURRICULUM, topics: [], attempts: [], today: TODAY, count: 5 };
    expect(selectQuestions({ ...args, seed: "a" })).toEqual(selectQuestions({ ...args, seed: "a" }));
    const q = QUESTIONS[0];
    expect(optionOrder("x", q.id, q.options)).toEqual(optionOrder("x", q.id, q.options));
    expect([...optionOrder("x", q.id, q.options)].sort((a, b) => a.id.localeCompare(b.id))).toEqual(q.options);
  });
});

describe("practice and review", () => {
  it("caps practice XP per day", () => {
    let s = onboarded();
    for (let i = 0; i < 4; i++) {
      const r = startPractice(s, { kind: "practice", topics: ["loops"] }, ctxFor(TODAY));
      s = finish(r.state, r.attemptId!, TODAY, 5);
    }
    expect(computeXp(s).practice).toBe(XP_RULES.practiceSession * XP_RULES.practiceSessionsPerDay);
  });

  it("reviews only past mistakes and returns null when there are none", () => {
    const s = onboarded();
    expect(startPractice(s, { kind: "review" }, ctxFor(TODAY)).attemptId).toBeNull();
  });
});

describe("manual logging", () => {
  it("upgrades minimum → full and nets the right XP after undo and re-log", () => {
    let s = onboarded();
    const reading = s.habits.find((h) => h.name === "Reading")!;
    const c = ctxFor(TODAY);
    s = setManualCompletion(s, reading.id, TODAY, "minimum", c);
    s = setManualCompletion(s, reading.id, TODAY, "full", c);
    expect(s.completions).toHaveLength(1);
    expect(computeXp(s).habits).toBe(XP_RULES.habitFull);

    for (let i = 0; i < 5; i++) {
      s = setManualCompletion(s, reading.id, TODAY, null, c);
      s = setManualCompletion(s, reading.id, TODAY, "full", c);
    }
    expect(computeXp(s).habits).toBe(XP_RULES.habitFull);
  });

  it("rejects future dates and dates too far back", () => {
    const s = onboarded("2026-11-01");
    const reading = s.habits.find((h) => h.name === "Reading")!;
    expect(setManualCompletion(s, reading.id, "2026-11-30", "full", ctxFor("2026-11-25"))).toBe(s);
    expect(setManualCompletion(s, reading.id, "2026-11-10", "full", ctxFor("2026-11-25"))).toBe(s);
    expect(setManualCompletion(s, reading.id, "2026-11-20", "full", ctxFor("2026-11-25"))).not.toBe(s);
  });
});

describe("coding sessions", () => {
  it("sum up per day and reach full at the goal; deleting downgrades", () => {
    let s = onboarded();
    const coding = codingHabit(s)!;
    const level = () => levelOn(indexCompletions(effectiveCompletions(s)), coding.id, TODAY);
    const c = ctxFor(TODAY);

    s = addSession(s, { date: TODAY, durationMinutes: 20, activity: "project" }, c);
    expect(level()).toBe("minimum");
    s = addSession(s, { date: TODAY, durationMinutes: 25, activity: "tutorial" }, c);
    expect(level()).toBe("full");
    expect(computeXp(s).habits).toBe(XP_RULES.habitFull);

    s = deleteSession(s, s.sessions[1].id, c);
    expect(level()).toBe("minimum");
    s = deleteSession(s, s.sessions[0].id, c);
    expect(level()).toBeNull();
  });

  it("combines with the daily challenge without double XP", () => {
    let s = startDailyChallenge(onboarded(), ctxFor(TODAY));
    s = finish(s, dailyAttempt(s, TODAY)!.id, TODAY, 0);
    s = addSession(s, { date: TODAY, durationMinutes: 60, activity: "project" }, ctxFor(TODAY));
    expect(computeXp(s).habits).toBe(XP_RULES.habitFull);
  });
});

describe("topic performance", () => {
  it("doesn't call a topic strong on thin evidence", () => {
    let s = onboarded();
    const r = startPractice(s, { kind: "practice", topics: ["strings"] }, ctxFor(TODAY));
    s = finish(r.state, r.attemptId!, TODAY, 5);
    const perf = topicPerformance(s.attempts, QUESTIONS).get("strings")!;
    expect(perf.correct).toBe(perf.answered);
    expect(perf.answered).toBeLessThan(6);
    expect(perf.standing).not.toBe("strong");
  });
});

describe("levels", () => {
  it("follows the documented curve", () => {
    expect(levelInfo(0)).toEqual({ level: 1, current: 0, next: 100 });
    expect(levelInfo(100)).toEqual({ level: 2, current: 0, next: 200 });
    expect(levelInfo(350)).toEqual({ level: 3, current: 50, next: 300 });
  });
});
