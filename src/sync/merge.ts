import type { AppState, ChallengeAttempt, Tombstone, TombstoneKind, VersionMeta } from "@/domain/types";
import { completionKey, deletedVersion, liveVersion, newest, type Versioned } from "@/domain/versioning";

/**
 * Combine two copies of a user's state. Used when a guest signs in to an account that already has
 * data, and when a save conflicts with a newer copy from another device.
 *
 * Editable records (habits, completions, sessions, journal entries) carry a revision; deletions leave
 * tombstones. For every key the greatest version wins under one total order (see `compareVersions`),
 * so the result doesn't depend on which device merges or in what order: merging is commutative,
 * associative and idempotent, and a deletion of an entry, session or habit is final.
 * Attempts keep their own rule (answers are write-once); reports are append-only.
 */
export function mergeStates(local: AppState, remote: AppState): AppState {
  const profile = remote.profile.onboardingCompleted || !local.profile.onboardingCompleted ? remote.profile : local.profile;
  const tombs = [...remote.tombstones, ...local.tombstones];

  const habits = mergeKind("habit", remote.habits, local.habits, (h) => h.id, tombs);
  const deletedHabits = new Set(habits.tombstones.map((t) => t.key));
  const completions = mergeKind("completion", remote.completions, local.completions, completionKey, tombs);
  const sessions = mergeKind("session", remote.sessions, local.sessions, (s) => s.id, tombs);
  const entries = mergeKind("entry", remote.entries, local.entries, (e) => e.id, tombs);

  return {
    version: local.version,
    profile,
    habits: habits.live,
    completions: completions.live.filter((c) => !deletedHabits.has(c.habitId)),
    attempts: unionById(remote.attempts, local.attempts, pickAttempt),
    sessions: sessions.live,
    entries: entries.live.filter((e) => !deletedHabits.has(e.habitId)),
    tombstones: [...habits.tombstones, ...completions.tombstones, ...sessions.tombstones, ...entries.tombstones],
    reports: unionById(remote.reports, local.reports, (r) => r),
    ...(local.timer ?? remote.timer ? { timer: local.timer ?? remote.timer } : {}),
  };
}

/** Keep the newest version of every key; remote order first, then keys only the local copy has. */
function mergeKind<T extends VersionMeta & { createdAt?: string }>(
  kind: TombstoneKind,
  remote: T[],
  local: T[],
  keyOf: (r: T) => string,
  allTombstones: Tombstone[],
): { live: T[]; tombstones: Tombstone[] } {
  const versions = new Map<string, Versioned<T>[]>();
  const add = (key: string, v: Versioned<T>) => {
    const list = versions.get(key);
    if (list) list.push(v);
    else versions.set(key, [v]);
  };
  for (const r of [...remote, ...local]) add(keyOf(r), liveVersion(r));
  for (const t of allTombstones) if (t.kind === kind) add(t.key, deletedVersion(t));

  const live: T[] = [];
  const tombstones: Tombstone[] = [];
  for (const list of versions.values()) {
    const winner = newest(list);
    if (winner.deleted) tombstones.push(winner.record);
    else live.push(winner.record);
  }
  return { live, tombstones };
}

function unionById<T extends { id: string }>(primary: T[], secondary: T[], resolve: (a: T, b: T) => T): T[] {
  const byId = new Map(primary.map((x) => [x.id, x]));
  for (const item of secondary) {
    const existing = byId.get(item.id);
    byId.set(item.id, existing ? resolve(existing, item) : item);
  }
  return [...byId.values()];
}

/** Same attempt on two devices: keep the one with more progress (answers are write-once). */
function pickAttempt(a: ChallengeAttempt, b: ChallengeAttempt): ChallengeAttempt {
  if (!!a.completedAt !== !!b.completedAt) return a.completedAt ? a : b;
  return b.answers.length > a.answers.length ? b : a;
}

/** True when a state has nothing worth keeping (fresh, never onboarded). */
export function isEmptyState(state: AppState): boolean {
  return (
    !state.profile.onboardingCompleted &&
    state.habits.length === 0 &&
    state.completions.length === 0 &&
    state.attempts.length === 0 &&
    state.sessions.length === 0 &&
    state.entries.length === 0
  );
}
