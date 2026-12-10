import { beforeEach, describe, expect, it, vi } from "vitest";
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

  it("still merges guest data into the account that signs in", async () => {
    const guest = onboardedPerson();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guest));

    const { startSync } = await import("./engine");
    startSync();
    await signIn("user-b");

    expect(JSON.stringify(cloud.rows.get("user-b")!.state)).toContain(guest.habits[0].id);
  });

  it("Erase all data removes every set-aside copy too", async () => {
    localStorage.setItem(`${SET_ASIDE_PREFIX}user-a:2026-12-09T00:00:00.000Z`, "{}");
    localStorage.setItem(`${SET_ASIDE_PREFIX}user-c:2026-12-09T00:00:00.000Z`, "{}");
    const { clearSetAsideCopies } = await import("./engine");
    clearSetAsideCopies();
    expect(Object.keys(localStorage).filter((k) => k.startsWith(SET_ASIDE_PREFIX))).toEqual([]);
  });
});
