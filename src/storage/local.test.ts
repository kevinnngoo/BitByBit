import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { completeOnboarding, createInitialState } from "@/domain/state";
import { ctxFor, done } from "@/domain/test-helpers";
import { parseStoredState, serializeState } from "./local";
import { indexCompletions, levelOn } from "@/domain/completions";
import { effectiveCompletions } from "@/domain/credit";
import { streakInfo } from "@/domain/progress";
import { computeXp } from "@/domain/xp";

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

describe("v2 → v3 migration", () => {
  const raw = readFileSync("src/storage/fixtures/v2-state.json", "utf8");
  const v2 = JSON.parse(raw);

  it("migrates a v2 state to v3 without losing anything", () => {
    const r = parseStoredState(raw, NOW, "UTC");
    expect(r.issue).toBeUndefined();
    const s = r.state;
    expect(s.version).toBe(3);
    expect(s.entries).toEqual([]);
    expect(s.tombstones).toEqual([]);
    expect(s.attempts).toEqual(v2.attempts);
    expect(s.profile).toEqual(v2.profile);
    const strip = <T extends object>(x: T) => {
      const { rev, updatedAt, editedBy, counts, credit, ...rest } = x as Record<string, unknown>;
      void rev; void updatedAt; void editedBy; void counts; void credit;
      return rest;
    };
    expect(s.habits.map(strip)).toEqual(v2.habits);
    for (const rec of [...s.habits, ...s.completions, ...s.sessions]) {
      expect(rec).toMatchObject({ rev: 1, editedBy: "legacy" });
    }
    expect(s.completions.some((c) => (c.source as string) === "session")).toBe(false);
    expect(s.completions.map(strip)).toEqual(
      v2.completions.filter((c: { source: string }) => c.source !== "session").map((c: object) => {
        const { updatedAt, ...rest } = c as Record<string, unknown>;
        void updatedAt;
        return rest;
      }),
    );
    expect(s.sessions.map((x) => x.id)).toEqual(v2.sessions.map((x: { id: string }) => x.id));
    const creditOn = (d: string) => s.sessions.filter((x) => x.date === d).map((x) => x.credit);
    expect(creditOn("2026-12-02")).toEqual(["full", "full"]);
    expect(creditOn("2026-12-03")).toEqual(["minimum"]);
  });

  it("migrating twice equals once", () => {
    const once = parseStoredState(raw, NOW, "UTC").state;
    const twice = parseStoredState(serializeState(once), NOW, "UTC").state;
    expect(twice).toEqual(once);
  });

  it("keeps XP, streaks and calendar levels identical", () => {
    const after = parseStoredState(raw, NOW, "UTC").state;
    const before = { ...v2, entries: [] };
    expect(computeXp(after)).toEqual(computeXp(before));
    const idxBefore = indexCompletions(v2.completions);
    const idxAfter = indexCompletions(effectiveCompletions(after));
    for (const h of after.habits) {
      for (const d of ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]) {
        expect([h.name, d, levelOn(idxAfter, h.id, d)]).toEqual([h.name, d, levelOn(idxBefore, h.id, d)]);
      }
      const ctxB = { index: idxBefore, today: "2026-12-04", weekStartsOn: 1 as const };
      const ctxA = { index: idxAfter, today: "2026-12-04", weekStartsOn: 1 as const };
      expect(streakInfo(h, ctxA)).toEqual(streakInfo(h, ctxB));
    }
  });
});
