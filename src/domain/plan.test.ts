import { describe, expect, it } from "vitest";
import { getQuestion } from "@/content/bank";
import { isPro, practiceRemaining, PLAN } from "./plan";
import { completeOnboarding, createInitialState, dailyAttempt, nextLanguageSwitch, setLanguage, startDailyChallenge, startPractice, submitAnswer } from "./state";
import { ctxFor } from "./test-helpers";
import { computeXp, XP_RULES } from "./xp";
import type { AppState } from "./types";

const TODAY = "2026-12-04";
const NOW = `${TODAY}T12:00:00.000Z`;

function onboarded(): AppState {
  const ctx = ctxFor(TODAY);
  return completeOnboarding(
    createInitialState(ctx.now, "UTC"),
    { careerGoal: "better-job", learningTopics: [], dailyMinutes: 15, codingSchedule: { kind: "daily" }, extras: [], language: "python" },
    ctx,
  );
}

describe("entitlements", () => {
  it("is Pro only for a paid plan in good standing whose period hasn't ended", () => {
    expect(isPro(null, NOW)).toBe(false);
    expect(isPro({ plan: "pro", status: "active", currentPeriodEnd: "2027-01-01T00:00:00Z" }, NOW)).toBe(true);
    expect(isPro({ plan: "pro", status: "trialing", currentPeriodEnd: null }, NOW)).toBe(true);
    expect(isPro({ plan: "pro", status: "canceled", currentPeriodEnd: "2027-01-01T00:00:00Z" }, NOW)).toBe(false);
    expect(isPro({ plan: "pro", status: "active", currentPeriodEnd: "2026-12-01T00:00:00Z" }, NOW)).toBe(false);
    expect(isPro({ plan: "free", status: "active", currentPeriodEnd: null }, NOW)).toBe(false);
  });
});

describe("practice limits", () => {
  it("allows 3 free practice sessions a day, never counting the daily challenge", () => {
    let s = startDailyChallenge(onboarded(), ctxFor(TODAY));
    expect(practiceRemaining(s, TODAY, false)).toBe(PLAN.free.practiceSessionsPerDay);
    for (let i = 0; i < 3; i++) s = startPractice(s, { kind: "lesson", topic: "py-basics" }, ctxFor(TODAY)).state;
    expect(practiceRemaining(s, TODAY, false)).toBe(0);
    expect(practiceRemaining(s, TODAY, true)).toBe(Infinity);
    expect(practiceRemaining(s, "2026-12-05", false)).toBe(3);
  });
});

describe("languages", () => {
  it("runs the daily challenge in the chosen language", () => {
    const s = startDailyChallenge(onboarded(), ctxFor(TODAY));
    const daily = dailyAttempt(s, TODAY)!;
    expect(daily.id).toBe(`daily:python:${TODAY}`);
    expect(daily.language).toBe("python");
    expect(daily.questionIds.every((id) => getQuestion(id)!.language === "python")).toBe(true);
  });

  it("allows only one rewarded daily challenge per date, even after switching language", () => {
    let s = startDailyChallenge(onboarded(), ctxFor(TODAY));
    const id = dailyAttempt(s, TODAY)!.id;
    for (const qid of dailyAttempt(s, TODAY)!.questionIds) s = submitAnswer(s, id, qid, getQuestion(qid)!.correctOptionId, ctxFor(TODAY));
    const xp = computeXp(s).total;
    s = setLanguage(s, "sql", ctxFor(TODAY), true);
    expect(s.profile.language).toBe("sql");
    const again = startDailyChallenge(s, ctxFor(TODAY));
    expect(again).toBe(s);
    expect(computeXp(again).total).toBe(xp);
    // Even a forged second daily attempt for the same date pays nothing extra.
    const forged = { ...dailyAttempt(s, TODAY)!, id: `daily:sql:${TODAY}`, language: "sql" as const };
    expect(computeXp({ ...s, attempts: [...s.attempts, forged] }).challenges).toBe(XP_RULES.dailyChallengeComplete + 5 * XP_RULES.perCorrectAnswer);
  });

  it("lets free plans switch language once a week and Pro any time", () => {
    let s = onboarded();
    s = setLanguage(s, "javascript", ctxFor(TODAY), false);
    expect(s.profile.language).toBe("javascript");
    expect(nextLanguageSwitch(s, TODAY, false)).toBe("2026-12-11");
    expect(setLanguage(s, "sql", ctxFor("2026-12-10"), false).profile.language).toBe("javascript");
    expect(setLanguage(s, "sql", ctxFor("2026-12-11"), false).profile.language).toBe("sql");
    expect(setLanguage(s, "sql", ctxFor(TODAY), true).profile.language).toBe("sql");
  });

  it("keeps practice and review inside the active language", () => {
    let s = onboarded();
    const r = startPractice(s, { kind: "practice", topics: ["loops", "py-loops"] }, ctxFor(TODAY));
    s = r.state;
    const attempt = s.attempts.find((a) => a.id === r.attemptId)!;
    expect(attempt.language).toBe("python");
    expect(attempt.questionIds.every((id) => getQuestion(id)!.language === "python")).toBe(true);
  });
});
