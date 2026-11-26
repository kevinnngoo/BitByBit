import { describe, expect, it } from "vitest";
import { completeOnboarding, createInitialState } from "@/domain/state";
import { ctxFor, done } from "@/domain/test-helpers";
import { parseStoredState, serializeState } from "./local";

const NOW = "2026-11-25T12:00:00.000Z";

describe("local persistence", () => {
  it("starts fresh with no stored data", () => {
    const r = parseStoredState(null, NOW, "UTC");
    expect(r.issue).toBeUndefined();
    expect(r.state.profile.onboardingCompleted).toBe(false);
  });

  it("round-trips state", () => {
    const ctx = ctxFor("2026-11-25");
    const state = completeOnboarding(
      createInitialState(NOW, "America/New_York"),
      { learningTopics: ["loops"], dailyMinutes: 30, codingSchedule: { kind: "daily" }, extras: [] },
      ctx,
    );
    const r = parseStoredState(serializeState(state), NOW, "UTC");
    expect(r.issue).toBeUndefined();
    expect(r.state).toEqual(state);
  });

  it("flags corrupt JSON and invalid shapes instead of crashing", () => {
    expect(parseStoredState("{not json", NOW, "UTC").issue).toBe("corrupt");
    expect(parseStoredState(JSON.stringify({ version: 1, habits: "nope" }), NOW, "UTC").issue).toBe("corrupt");
  });

  it("refuses to downgrade data written by a newer version", () => {
    expect(parseStoredState(JSON.stringify({ version: 99 }), NOW, "UTC").issue).toBe("newer-version");
  });

  it("collapses duplicate completions on load", () => {
    const state = createInitialState(NOW, "UTC");
    const dup = { ...done("h1", "2026-11-25"), id: "second" };
    const raw = serializeState({ ...state, completions: [done("h1", "2026-11-25"), dup] });
    expect(parseStoredState(raw, NOW, "UTC").state.completions).toHaveLength(1);
  });
});
