import { describe, expect, it } from "vitest";
import { seededRandom } from "@/domain/challenge";
import { createInitialState } from "@/domain/state";
import { makeHabit } from "@/domain/test-helpers";
import type { AppState, Completion, CodingSession, HabitEntry, Tombstone } from "@/domain/types";
import { mergeStates } from "./merge";

const BASE = createInitialState("2026-12-01T00:00:00.000Z", "UTC");
const HABIT = makeHabit({ id: "read", category: "reading", rev: 1, updatedAt: "2026-12-01T00:00:00.000Z", editedBy: "legacy" });

const at = (h: number) => `2026-12-09T${String(h).padStart(2, "0")}:00:00.000Z`;

function entry(rev: number, opts: Partial<HabitEntry> = {}): HabitEntry {
  return {
    id: "e1",
    habitId: "read",
    date: "2026-12-09",
    quantity: 15,
    note: "Atomic Habits ch. 3",
    counts: "minimum",
    credit: "minimum",
    createdAt: at(9),
    rev,
    updatedAt: at(9),
    editedBy: "pc",
    ...opts,
  };
}

function tomb(kind: Tombstone["kind"], key: string, rev: number, editedBy = "pc", hour = 13): Tombstone {
  return { kind, key, rev, deletedAt: at(hour), editedBy };
}

function state(parts: Partial<AppState>): AppState {
  return { ...BASE, habits: [HABIT], ...parts };
}

/** Order-insensitive view of the merged content, for property checks. */
function norm(s: AppState) {
  const by = <T,>(xs: T[], k: (x: T) => string) => [...xs].sort((a, b) => k(a).localeCompare(k(b)));
  return {
    habits: by(s.habits, (h) => h.id),
    completions: by(s.completions, (c) => `${c.habitId}|${c.date}|${c.source}`),
    sessions: by(s.sessions, (x) => x.id),
    entries: by(s.entries, (x) => x.id),
    tombstones: by(s.tombstones, (t) => `${t.kind}|${t.key}`),
  };
}

describe("merge: the owner's scenarios", () => {
  it("phone's offline edit loses to the PC's later deletion", () => {
    const pc = state({ entries: [], tombstones: [tomb("entry", "e1", 2)] });
    const phone = state({ entries: [entry(2, { quantity: 20, updatedAt: at(12), editedBy: "phone" })] });
    for (const m of [mergeStates(phone, pc), mergeStates(pc, phone)]) {
      expect(m.entries).toEqual([]);
      expect(m.tombstones).toHaveLength(1);
    }
  });

  it("five offline edits still lose to a deletion at a lower revision", () => {
    const pc = state({ tombstones: [tomb("entry", "e1", 2)] });
    const phone = state({ entries: [entry(6, { quantity: 40, updatedAt: at(14), editedBy: "phone" })] });
    expect(mergeStates(phone, pc).entries).toEqual([]);
    expect(mergeStates(pc, phone).entries).toEqual([]);
  });

  it("concurrent edits at the same revision pick the same winner on both devices", () => {
    const pc = state({ entries: [entry(2, { quantity: 18, updatedAt: at(11) })] });
    const phone = state({ entries: [entry(2, { quantity: 20, updatedAt: at(12), editedBy: "phone" })] });
    expect(mergeStates(pc, phone).entries).toEqual(mergeStates(phone, pc).entries);
    expect(mergeStates(pc, phone).entries[0].quantity).toBe(20);
  });

  it("a wrong clock only breaks ties; a higher revision wins whatever its time", () => {
    const fastClock = state({ entries: [entry(2, { quantity: 99, updatedAt: "2030-01-01T00:00:00.000Z", editedBy: "fast" })] });
    const newer = state({ entries: [entry(3, { quantity: 20, updatedAt: at(10) })] });
    expect(mergeStates(fastClock, newer).entries[0].quantity).toBe(20);
    expect(mergeStates(newer, fastClock).entries[0].quantity).toBe(20);
  });

  it("both devices deleting the same entry leaves one tombstone", () => {
    const a = state({ tombstones: [tomb("entry", "e1", 2, "pc", 13)] });
    const b = state({ tombstones: [tomb("entry", "e1", 3, "phone", 14)] });
    const m = mergeStates(a, b);
    expect(m.tombstones).toHaveLength(1);
    expect(norm(mergeStates(b, a))).toEqual(norm(m));
  });

  it("Min undone on the PC, then logged again on the phone, stays logged", () => {
    const key = "read|2026-12-09|manual";
    const pc = state({ tombstones: [tomb("completion", key, 2)] });
    const relogged: Completion = {
      id: "c2", habitId: "read", date: "2026-12-09", level: "minimum", source: "manual",
      createdAt: at(15), updatedAt: at(15), rev: 3, editedBy: "phone",
    };
    const phone = state({ completions: [relogged], tombstones: [] });
    for (const m of [mergeStates(pc, phone), mergeStates(phone, pc)]) {
      expect(m.completions).toEqual([relogged]);
      expect(m.tombstones).toEqual([]);
    }
  });

  it("an old device with stale copies of deleted records doesn't bring them back", () => {
    const session: CodingSession = {
      id: "s1", date: "2026-12-01", durationMinutes: 20, activity: "project", counts: "minimum", credit: "minimum",
      createdAt: at(8), rev: 1, updatedAt: at(8), editedBy: "legacy",
    };
    const stale = state({ entries: [entry(1)], sessions: [session] });
    const cloud = state({ tombstones: [tomb("entry", "e1", 2), tomb("session", "s1", 2)] });
    const m = mergeStates(stale, cloud);
    expect(m.entries).toEqual([]);
    expect(m.sessions).toEqual([]);
  });

  it("deleting a habit removes entries and completions added concurrently on another device", () => {
    const deleted = state({ habits: [], tombstones: [tomb("habit", "read", 2)] });
    const completion: Completion = {
      id: "c1", habitId: "read", date: "2026-12-09", level: "full", source: "manual",
      createdAt: at(9), updatedAt: at(9), rev: 1, editedBy: "phone",
    };
    const other = state({ entries: [entry(1)], completions: [completion] });
    for (const m of [mergeStates(deleted, other), mergeStates(other, deleted)]) {
      expect(m.habits).toEqual([]);
      expect(m.entries).toEqual([]);
      expect(m.completions).toEqual([]);
    }
  });

  it("credit written under different todays merges identically in either order", () => {
    const a = state({ entries: [entry(2, { credit: "full", updatedAt: at(10), editedBy: "a" })] });
    const b = state({ entries: [entry(2, { credit: "none", updatedAt: at(10), editedBy: "b" })] });
    expect(mergeStates(a, b).entries).toEqual(mergeStates(b, a).entries);
  });

  it("keeps legacy records without metadata, preferring any versioned edit", () => {
    const legacyHabit = { ...HABIT, rev: undefined, updatedAt: undefined, editedBy: undefined, name: "Old name" };
    const edited = { ...HABIT, rev: 2, updatedAt: at(10), editedBy: "pc", name: "New name" };
    expect(mergeStates(state({ habits: [legacyHabit] }), state({ habits: [edited] })).habits[0].name).toBe("New name");
    expect(mergeStates(state({ habits: [edited] }), state({ habits: [legacyHabit] })).habits[0].name).toBe("New name");
  });
});

describe("merge: algebraic properties", () => {
  const KEYS = ["e1", "e2", "e3"];
  function randomState(rand: () => number): AppState {
    const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
    const entries: HabitEntry[] = [];
    const tombstones: Tombstone[] = [];
    const completions: Completion[] = [];
    for (let i = 0; i < 4; i++) {
      const id = pick(KEYS);
      const rev = 1 + Math.floor(rand() * 4);
      const dev = pick(["pc", "phone", "tablet"]);
      const hour = 9 + Math.floor(rand() * 6);
      if (rand() < 0.3) tombstones.push(tomb("entry", id, rev, dev, hour));
      else entries.push(entry(rev, { id, quantity: Math.floor(rand() * 30), updatedAt: at(hour), editedBy: dev }));
      const day = pick(["2026-12-08", "2026-12-09"]);
      const crev = 1 + Math.floor(rand() * 4);
      if (rand() < 0.4) tombstones.push(tomb("completion", `read|${day}|manual`, crev, dev, hour));
      else completions.push({
        id: `c-${dev}-${i}`, habitId: "read", date: day, level: rand() < 0.5 ? "minimum" : "full", source: "manual",
        createdAt: at(hour), updatedAt: at(hour), rev: crev, editedBy: dev,
      });
    }
    // Normalize through a merge with an empty state so each generated state is itself consistent.
    return mergeStates(state({ entries, tombstones, completions }), state({}));
  }

  it("is commutative, associative and idempotent over 200 random histories", () => {
    const rand = seededRandom(20261209);
    for (let i = 0; i < 200; i++) {
      const a = randomState(rand);
      const b = randomState(rand);
      const c = randomState(rand);
      expect(norm(mergeStates(a, b))).toEqual(norm(mergeStates(b, a)));
      expect(norm(mergeStates(mergeStates(a, b), c))).toEqual(norm(mergeStates(a, mergeStates(b, c))));
      expect(norm(mergeStates(a, a))).toEqual(norm(a));
      expect(norm(mergeStates(mergeStates(a, b), b))).toEqual(norm(mergeStates(a, b)));
    }
  });

  it("never lets a deleted entry come back, whatever the sync order", () => {
    const rand = seededRandom(7);
    for (let i = 0; i < 200; i++) {
      const parts = [randomState(rand), randomState(rand), randomState(rand)];
      const merged = parts.reduce((acc, s) => mergeStates(acc, s));
      const deleted = new Set(parts.flatMap((p) => p.tombstones.filter((t) => t.kind === "entry").map((t) => t.key)));
      for (const e of merged.entries) expect(deleted.has(e.id)).toBe(false);
    }
  });
});
