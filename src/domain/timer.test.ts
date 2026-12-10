import { describe, expect, it } from "vitest";
import { effectiveCompletions } from "./credit";
import { indexCompletions, levelOn } from "./completions";
import { codingHabit, completeOnboarding, createInitialState } from "./state";
import { newId } from "./test-helpers";
import { cancelTimer, elapsedMs, finishTimer, pauseTimer, resumeTimer, startTimer } from "./timer";
import type { ActionContext } from "./state";

const at = (iso: string, today = iso.slice(0, 10)): ActionContext => ({ now: iso, today, newId, deviceId: "test-device" });

function base() {
  const c = at("2026-11-25T09:00:00.000Z");
  return completeOnboarding(
    createInitialState(c.now, "UTC"),
    { learningTopics: [], dailyMinutes: 45, codingSchedule: { kind: "daily" }, extras: [] },
    c,
  );
}

describe("focus timer", () => {
  it("tracks elapsed time across pause and resume using timestamps", () => {
    let s = startTimer(base(), { plannedMinutes: 25, activity: "project" }, at("2026-11-25T10:00:00.000Z"));
    s = pauseTimer(s, at("2026-11-25T10:10:00.000Z"));
    // Time passing while paused doesn't count.
    expect(elapsedMs(s.timer!, Date.parse("2026-11-25T11:00:00.000Z"))).toBe(10 * 60_000);
    s = resumeTimer(s, at("2026-11-25T11:00:00.000Z"));
    expect(elapsedMs(s.timer!, Date.parse("2026-11-25T11:05:00.000Z"))).toBe(15 * 60_000);
  });

  it("doesn't start a second timer", () => {
    const s = startTimer(base(), { plannedMinutes: 25, activity: "project" }, at("2026-11-25T10:00:00.000Z"));
    expect(startTimer(s, { plannedMinutes: 5, activity: "docs" }, at("2026-11-25T10:01:00.000Z"))).toBe(s);
  });

  it("finishing logs a session on the start date and completes the full goal", () => {
    let s = startTimer(base(), { plannedMinutes: 45, activity: "project", project: "TradeOps" }, at("2026-11-25T23:30:00.000Z"));
    // Finishes after local midnight; the session still belongs to the day it started.
    s = finishTimer(s, at("2026-11-26T00:16:00.000Z"), "Wrote order matching tests");
    expect(s.timer).toBeUndefined();
    expect(s.sessions).toEqual([
      expect.objectContaining({ date: "2026-11-25", durationMinutes: 46, project: "TradeOps", notes: "Wrote order matching tests" }),
    ]);
    expect(levelOn(indexCompletions(effectiveCompletions(s)), codingHabit(s)!.id, "2026-11-25")).toBe("full");
  });

  it("discards accidental sub-30-second timers and supports cancel", () => {
    let s = startTimer(base(), { plannedMinutes: 25, activity: "project" }, at("2026-11-25T10:00:00.000Z"));
    s = finishTimer(s, at("2026-11-25T10:00:10.000Z"));
    expect(s.sessions).toHaveLength(0);
    expect(s.timer).toBeUndefined();
    s = cancelTimer(startTimer(s, { plannedMinutes: 25, activity: "project" }, at("2026-11-25T10:00:00.000Z")));
    expect(s.timer).toBeUndefined();
  });

  it("ignores clocks that jump backwards", () => {
    const s = startTimer(base(), { plannedMinutes: 25, activity: "project" }, at("2026-11-25T10:00:00.000Z"));
    expect(elapsedMs(s.timer!, Date.parse("2026-11-25T09:00:00.000Z"))).toBe(0);
  });
});
