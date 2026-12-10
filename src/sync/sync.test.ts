import { describe, expect, it } from "vitest";
import { completeOnboarding, createInitialState, setManualCompletion, startDailyChallenge, deleteHabit } from "@/domain/state";
import { ctxFor } from "@/domain/test-helpers";
import { appStateSchema, type AppState } from "@/domain/types";
import { isEmptyState, mergeStates } from "./merge";
import { ConflictError, InvalidRemoteError, OutdatedAppError, StateTooLargeError, push, reconcile, syncErrorMessage, type CloudAdapter } from "./reconcile";

const parse = (raw: unknown) => {
  const r = appStateSchema.safeParse(raw);
  return r.success ? r.data : null;
};

class FakeCloud implements CloudAdapter {
  stored: { state: unknown; revision: number } | null = null;
  saves = 0;
  /** Simulate another device saving right before our next save. */
  interfere: (() => void) | null = null;
  async load() {
    return this.stored ? structuredClone(this.stored) : null;
  }
  async save(state: AppState, expected: number) {
    if (this.interfere) {
      const f = this.interfere;
      this.interfere = null;
      f();
    }
    const current = this.stored?.revision ?? 0;
    if (current !== expected) throw new ConflictError();
    this.saves++;
    this.stored = { state: structuredClone(state), revision: current + 1 };
    return current + 1;
  }
}

function onboarded(day = "2026-11-25") {
  const c = ctxFor(day);
  return completeOnboarding(
    createInitialState(c.now, "UTC"),
    { learningTopics: [], dailyMinutes: 30, codingSchedule: { kind: "daily" }, extras: ["reading"] },
    c,
  );
}

describe("reconcile", () => {
  it("uploads guest data to a brand-new account", async () => {
    const cloud = new FakeCloud();
    const local = onboarded();
    const r = await reconcile(local, 0, cloud, parse);
    expect(r.revision).toBe(1);
    expect(cloud.stored?.state).toEqual(local);
  });

  it("adopts the account's data on a fresh browser instead of overwriting it", async () => {
    const cloud = new FakeCloud();
    const account = onboarded();
    cloud.stored = { state: account, revision: 4 };
    const fresh = createInitialState("2026-11-26T00:00:00.000Z", "UTC");
    expect(isEmptyState(fresh)).toBe(true);
    const r = await reconcile(fresh, 0, cloud, parse);
    expect(r.state).toEqual(account);
    expect(r.revision).toBe(5);
  });

  it("merges guest progress into an existing account without losing either side", async () => {
    const cloud = new FakeCloud();
    let account = onboarded("2026-11-20");
    const reading = account.habits.find((h) => h.name === "Reading")!;
    account = setManualCompletion(account, reading.id, "2026-11-20", "full", ctxFor("2026-11-20"));
    cloud.stored = { state: account, revision: 2 };

    let guest = onboarded("2026-11-25");
    guest = startDailyChallenge(guest, ctxFor("2026-11-25"));

    const r = await reconcile(guest, 0, cloud, parse);
    expect(r.state.completions).toHaveLength(1);
    expect(r.state.attempts).toHaveLength(1);
    expect(r.state.habits.length).toBe(account.habits.length + guest.habits.length);
    expect(r.state.profile).toEqual(account.profile);
  });

  it("refuses to overwrite a cloud copy it can't read", async () => {
    const cloud = new FakeCloud();
    cloud.stored = { state: { version: 1, garbage: true }, revision: 3 };
    await expect(reconcile(onboarded(), 0, cloud, parse)).rejects.toBeInstanceOf(InvalidRemoteError);
    expect(cloud.saves).toBe(0);
  });

  it("retries once when another device saves concurrently", async () => {
    const cloud = new FakeCloud();
    const other = onboarded();
    cloud.stored = { state: other, revision: 1 };
    cloud.interfere = () => {
      cloud.stored = { state: other, revision: 2 };
    };
    const r = await reconcile(onboarded(), 1, cloud, parse);
    expect(r.revision).toBe(3);
  });
});

describe("push", () => {
  it("saves directly when nothing changed remotely", async () => {
    const cloud = new FakeCloud();
    const s = onboarded();
    const first = await reconcile(s, 0, cloud, parse);
    const s2 = deleteHabit(first.state, first.state.habits[1].id, ctxFor("2026-11-25"));
    const r = await push(s2, first.revision, cloud, parse);
    expect(r.revision).toBe(2);
    expect((cloud.stored!.state as AppState).habits).toHaveLength(1); // deletion propagates
  });

  it("merges when another device saved first", async () => {
    const cloud = new FakeCloud();
    const base = await reconcile(onboarded(), 0, cloud, parse);
    const reading = base.state.habits.find((h) => h.name === "Reading")!;
    // Device B logs reading and saves.
    const b = setManualCompletion(base.state, reading.id, "2026-11-25", "full", ctxFor("2026-11-25"));
    await push(b, base.revision, cloud, parse);
    // Device A, still on the old revision, logs a challenge.
    const a = startDailyChallenge(base.state, ctxFor("2026-11-25"));
    const r = await push(a, base.revision, cloud, parse);
    expect(r.state.completions).toHaveLength(1);
    expect(r.state.attempts).toHaveLength(1);
    expect(r.revision).toBe(3);
  });
});

describe("mergeStates", () => {
  it("keeps the more complete copy of the same challenge attempt", () => {
    const s = startDailyChallenge(onboarded(), ctxFor("2026-11-25"));
    const a = s.attempts[0];
    const answered = { ...s, attempts: [{ ...a, answers: [{ questionId: a.questionIds[0], selectedOptionId: "a", correct: false, answeredAt: "x" }] }] };
    expect(mergeStates(s, answered).attempts[0].answers).toHaveLength(1);
    expect(mergeStates(answered, s).attempts[0].answers).toHaveLength(1);
  });
});

describe("sync error messages", () => {
  it("asks for a reload when the server refuses an outdated app's save", () => {
    expect(syncErrorMessage(new OutdatedAppError(), true)).toBe("BitByBit was updated. Reload to keep syncing.");
  });
  it("explains when the data is too large for the account", () => {
    expect(syncErrorMessage(new StateTooLargeError(), true)).toMatch(/too large to sync.*Export a copy/);
  });
  it("explains an unreadable cloud copy, and stays quiet offline", () => {
    expect(syncErrorMessage(new InvalidRemoteError(), true)).toBe("The copy saved in your account couldn't be read");
    expect(syncErrorMessage(new Error("x"), false)).toBeUndefined();
    expect(syncErrorMessage(new Error("x"), true)).toMatch(/Couldn't sync right now/);
  });
});
