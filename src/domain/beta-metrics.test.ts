import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { METRIC_EVENTS, metricEventsFor } from "./beta-metrics";
import { createInitialState } from "./state";
import { done } from "./test-helpers";
import type { AppState, ChallengeAttempt } from "./types";

function state(createdAt = "2026-12-01T15:00:00.000Z"): AppState {
  const s = createInitialState(createdAt, "America/New_York");
  return { ...s, profile: { ...s.profile, onboardingCompleted: true } };
}

const attempt = (kind: ChallengeAttempt["kind"], date: string, completed = true): ChallengeAttempt => ({
  id: `${kind}:${date}`,
  kind,
  date,
  language: "java",
  questionIds: ["q1"],
  answers: [],
  startedAt: `${date}T12:00:00.000Z`,
  completedAt: completed ? `${date}T12:05:00.000Z` : undefined,
  contentVersion: 1,
});

describe("metricEventsFor", () => {
  it("sends nothing before onboarding", () => {
    const s = createInitialState("2026-12-01T15:00:00.000Z", "UTC");
    expect(metricEventsFor(s, "2026-12-01", false)).toEqual([]);
  });

  it("marks the first day as new and an installed app separately", () => {
    expect(metricEventsFor(state(), "2026-12-01", true)).toEqual(["active_day", "active_day_installed", "new_profile"]);
  });

  it("uses the profile's local start date for return buckets", () => {
    // 03:00 UTC on Dec 2 is still Dec 1 in New York.
    const s = state("2026-12-02T03:00:00.000Z");
    expect(metricEventsFor(s, "2026-12-01", false)).toContain("new_profile");
    expect(metricEventsFor(s, "2026-12-02", false)).toContain("returned_day_1");
    expect(metricEventsFor(s, "2026-12-08", false)).toContain("returned_week_2");
    expect(metricEventsFor(s, "2026-12-31", false)).toContain("returned_month_2");
    expect(metricEventsFor(s, "2026-12-04", false)).toEqual(["active_day"]);
  });

  it("counts only today's completed activity", () => {
    const s: AppState = {
      ...state(),
      attempts: [attempt("daily", "2026-12-03"), attempt("practice", "2026-12-03", false), attempt("practice", "2026-12-02")],
      completions: [done("h1", "2026-12-03"), done("h1", "2026-12-02", "full", "challenge")],
    };
    expect(metricEventsFor(s, "2026-12-03", false)).toEqual(["active_day", "daily_challenge_done", "habit_logged"]);
  });

  it("matches the events the database accepts", () => {
    const sql = readFileSync(join(__dirname, "..", "..", "supabase", "migrations", "20261207000000_beta_telemetry.sql"), "utf8");
    for (const e of METRIC_EVENTS) expect(sql).toContain(`'${e}'`);
  });
});
