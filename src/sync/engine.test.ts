import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { completeOnboarding, createInitialState } from "@/domain/state";
import { ctxFor } from "@/domain/test-helpers";
import type { AppState } from "@/domain/types";
import { STORAGE_KEY } from "@/storage/local";
import { SET_ASIDE_PREFIX } from "./ownership";

type Session = { user: { id: string; email?: string } } | null;
const cloud = vi.hoisted(() => ({
  rows: new Map<string, { state: unknown; revision: number }>(),
  current: null as string | null,
  authListener: null as null | ((event: string, session: Session) => void),
  signOut: vi.fn(async (options?: { scope?: string }) => ({ error: null, options })),
}));

vi.mock("./supabase", () => ({
  cloudConfigured: true,
  supabase: () => ({
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: (cb: (event: string, session: Session) => void) => {
        cloud.authListener = cb;
        return { data: { subscription: { unsubscribe() {} } } };
      },
      signOut: cloud.signOut,
    },
    from: () => ({
      select: () => ({ maybeSingle: async () => ({ data: cloud.rows.get(cloud.current!) ?? null, error: null }) }),
    }),
    rpc: async (_name: string, args: { p_state: unknown; p_expected_revision: number }) => {
      const row = cloud.rows.get(cloud.current!);
      if ((row?.revision ?? 0) !== args.p_expected_revision) return { data: null, error: { code: "40001", message: "conflict" } };
      const revision = args.p_expected_revision + 1;
      cloud.rows.set(cloud.current!, { state: args.p_state, revision });
      return { data: revision, error: null };
    },
  }),
}));
vi.mock("./plan", () => ({ clearEntitlement() {}, refreshEntitlement: async () => {} }));

function onboardedPerson(): AppState {
  const c = ctxFor("2026-12-08");
  return completeOnboarding(
    createInitialState(c.now, "UTC"),
    { learningTopics: [], dailyMinutes: 30, codingSchedule: { kind: "daily" }, extras: ["reading"] },
    c,
  );
}

// Each test loads a fresh copy of the engine. Detach the previous copy's window listeners, or it would
// answer this test's focus/online events as well.
const attached: [string, EventListenerOrEventListenerObject][] = [];
const add = window.addEventListener.bind(window);
beforeEach(() => {
  vi.spyOn(window, "addEventListener").mockImplementation((type: string, fn: EventListenerOrEventListenerObject) => {
    attached.push([type, fn]);
    add(type, fn);
  });
});
afterEach(() => {
  for (const [type, fn] of attached.splice(0)) window.removeEventListener(type, fn);
  vi.restoreAllMocks();
});

async function signIn(uid: string) {
  cloud.current = uid;
  cloud.authListener!("SIGNED_IN", { user: { id: uid } });
  await vi.waitFor(() => expect(cloud.rows.get(uid)).toBeDefined());
}

describe("signing in on a browser that holds another account's data", () => {
  beforeEach(() => {
    localStorage.clear();
    cloud.rows.clear();
    vi.resetModules();
  });

  it("never merges it into the new account, and keeps a local backup", async () => {
    const a = onboardedPerson();
    // Person A's session ended without "Sign out": their data and sync meta are still here.
    localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
    localStorage.setItem("bitbybit:sync-meta", JSON.stringify({ userId: "user-a", revision: 3 }));

    const { startSync } = await import("./engine");
    startSync();
    await signIn("user-b");

    const saved = JSON.stringify(cloud.rows.get("user-b")!.state);
    for (const h of a.habits) expect(saved).not.toContain(h.id);
    const setAside = Object.keys(localStorage).filter((k) => k.startsWith(`${SET_ASIDE_PREFIX}user-a:`));
    expect(setAside).toHaveLength(1);
    expect(localStorage.getItem(setAside[0])).toContain(a.habits[0].id);
  });

  it("gives the set-aside data back to its owner when they sign in again, including unsynced changes", async () => {
    const a = onboardedPerson();
    // A changed something offline that never reached the cloud, then the session ended.
    cloud.rows.set("user-a", { state: { ...a, habits: [] }, revision: 3 });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
    localStorage.setItem("bitbybit:sync-meta", JSON.stringify({ userId: "user-a", revision: 3 }));

    const { startSync } = await import("./engine");
    startSync();
    await signIn("user-b");
    cloud.authListener!("SIGNED_OUT", null);
    cloud.current = "user-a";
    cloud.authListener!("SIGNED_IN", { user: { id: "user-a" } });
    await vi.waitFor(() => expect(cloud.rows.get("user-a")!.revision).toBe(4));

    const saved = JSON.stringify(cloud.rows.get("user-a")!.state);
    for (const h of a.habits) expect(saved).toContain(h.id);
    expect(JSON.stringify(cloud.rows.get("user-b")!.state)).not.toContain(a.habits[0].id);
    expect(Object.keys(localStorage).filter((k) => k.startsWith(`${SET_ASIDE_PREFIX}user-a:`))).toHaveLength(0);
  });

  it("Erase all data removes every set-aside copy too", async () => {
    localStorage.setItem(`${SET_ASIDE_PREFIX}user-a:2026-12-09T00:00:00.000Z`, "{}");
    localStorage.setItem(`${SET_ASIDE_PREFIX}user-c:2026-12-09T00:00:00.000Z`, "{}");
    const { clearSetAsideCopies } = await import("./engine");
    clearSetAsideCopies();
    expect(Object.keys(localStorage).filter((k) => k.startsWith(SET_ASIDE_PREFIX))).toEqual([]);
  });
});

describe("signing in on a browser that holds guest progress", () => {
  let guest: AppState;
  beforeEach(() => {
    localStorage.clear();
    cloud.rows.clear();
    cloud.signOut.mockClear();
    vi.resetModules();
    guest = onboardedPerson();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guest));
  });

  /** A session arrives, wanted or not (a link someone else made works the same way). */
  async function arrive(uid = "user-b") {
    const engine = await import("./engine");
    const store = await import("@/store/app-store");
    engine.startSync();
    cloud.current = uid;
    cloud.authListener!("SIGNED_IN", { user: { id: uid, email: `${uid}@example.com` } });
    return { engine, store };
  }

  it("uploads nothing until the person confirms, even when they keep using the app", async () => {
    vi.useFakeTimers();
    try {
      const { engine, store } = await arrive();
      expect(engine.getSyncStatus().claim).toEqual({ email: "user-b@example.com" });
      // Not treated as signed in anywhere else in the app.
      expect(engine.getSyncStatus().email).toBeUndefined();
      store.dispatch((s) => ({ ...s, profile: { ...s.profile, displayName: "Sam" } }));
      window.dispatchEvent(new Event("online"));
      window.dispatchEvent(new Event("focus"));
      cloud.authListener!("TOKEN_REFRESHED", { user: { id: "user-b", email: "user-b@example.com" } });
      await vi.advanceTimersByTimeAsync(60_000);
      expect(cloud.rows.size).toBe(0);
      expect(localStorage.getItem("bitbybit:sync-meta")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("adds guest progress to the account after confirming, keeping what the account had", async () => {
    const existing = onboardedPerson();
    existing.habits = existing.habits.map((h) => ({ ...h, id: `account-${h.id}` }));
    cloud.rows.set("user-b", { state: existing, revision: 4 });
    const { engine } = await arrive();
    engine.confirmClaim();
    await vi.waitFor(() => expect(cloud.rows.get("user-b")!.revision).toBe(5));
    const saved = JSON.stringify(cloud.rows.get("user-b")!.state);
    expect(saved).toContain(`"${guest.habits[0].id}"`);
    expect(saved).toContain(existing.habits[0].id);
    expect(engine.getSyncStatus().claim).toBeUndefined();
    expect(engine.getSyncStatus().email).toBe("user-b@example.com");
  });

  it("signs out of this browser only and leaves guest progress alone when declined", async () => {
    const { engine } = await arrive();
    await engine.declineClaim();
    expect(cloud.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(cloud.rows.size).toBe(0);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(JSON.stringify(guest));
    expect(engine.getSyncStatus()).toMatchObject({ phase: "signed-out", claim: undefined });
  });

  it("doesn't ask on a browser with nothing to add", async () => {
    localStorage.clear();
    const { engine } = await arrive();
    expect(engine.getSyncStatus().claim).toBeUndefined();
    await vi.waitFor(() => expect(cloud.rows.has("user-b")).toBe(true));
  });

  it("doesn't ask again on a device that already synced with this account", async () => {
    localStorage.setItem("bitbybit:sync-meta", JSON.stringify({ userId: "user-b", revision: 0 }));
    const { engine } = await arrive();
    expect(engine.getSyncStatus().claim).toBeUndefined();
    await vi.waitFor(() => expect(cloud.rows.has("user-b")).toBe(true));
  });
});
