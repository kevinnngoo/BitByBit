import { describe, expect, it } from "vitest";
import { addEntry, completeOnboarding, createInitialState, deleteEntry } from "@/domain/state";
import { ctxFor } from "@/domain/test-helpers";
import type { AppState } from "@/domain/types";
import { importBackup } from "./import";

const TODAY = "2026-12-10";
const NOW = `${TODAY}T12:00:00.000Z`;

function person(): AppState {
  const c = ctxFor("2026-12-01");
  return completeOnboarding(
    createInitialState(c.now, "UTC"),
    { learningTopics: [], dailyMinutes: 30, codingSchedule: { kind: "daily" }, extras: ["reading"] },
    c,
  );
}

function withNote(s: AppState, note: string, date = "2026-12-08"): AppState {
  return addEntry(s, { habitId: s.habits[0].id, date, note, counts: "none" }, ctxFor(TODAY));
}

describe("importing a backup", () => {
  it("adds what the backup has without removing anything on this device", () => {
    const base = person();
    const device = withNote(base, "only on this device");
    const backup = withNote(base, "only in the backup");

    const result = importBackup(device, JSON.stringify(backup), NOW, "UTC");
    if (!result.ok) throw new Error(result.message);
    const notes = result.state.entries.map((e) => e.note);
    expect(notes).toEqual(expect.arrayContaining(["only on this device", "only in the backup"]));
    expect(result.added.entries).toBe(1);
  });

  it("restores everything onto a fresh device", () => {
    const backup = withNote(person(), "restored");
    const result = importBackup(createInitialState(NOW, "UTC"), JSON.stringify(backup), NOW, "UTC");
    if (!result.ok) throw new Error(result.message);
    expect(result.state.profile.onboardingCompleted).toBe(true);
    expect(result.state.entries.map((e) => e.note)).toEqual(["restored"]);
  });

  it("keeps deletions made after the backup was taken", () => {
    const backup = withNote(person(), "deleted later");
    const device = deleteEntry(backup, backup.entries[0].id, ctxFor(TODAY));
    const result = importBackup(device, JSON.stringify(backup), NOW, "UTC");
    if (!result.ok) throw new Error(result.message);
    expect(result.state.entries).toHaveLength(0);
  });

  it("upgrades backups saved in the old format", () => {
    const old = { ...person(), version: 2 } as Record<string, unknown>;
    delete old.entries;
    delete old.tombstones;
    const result = importBackup(createInitialState(NOW, "UTC"), JSON.stringify(old), NOW, "UTC");
    expect(result.ok).toBe(true);
  });

  it("refuses files it can't read, explaining why", () => {
    const notJson = importBackup(person(), "hello", NOW, "UTC");
    expect(notJson).toEqual({ ok: false, message: expect.stringMatching(/isn't a BitByBit backup/) });
    const newer = importBackup(person(), JSON.stringify({ ...person(), version: 99 }), NOW, "UTC");
    expect(newer).toEqual({ ok: false, message: expect.stringMatching(/newer version/) });
  });
});
