import { dedupeCompletions } from "@/domain/completions";
import type { AppState, ChallengeAttempt } from "@/domain/types";

/**
 * Combine two copies of a user's state without losing activity. Used when a
 * guest signs in to an account that already has data, and when a save
 * conflicts with a newer copy from another device.
 *
 * Rules: records are unioned by id; when both sides have the same record,
 * the more complete/newer one wins. Activity is never dropped. Known
 * limitation: a deletion made on one device can reappear if another device
 * edited concurrently (no tombstones yet).
 */
export function mergeStates(local: AppState, remote: AppState): AppState {
  const profile = remote.profile.onboardingCompleted || !local.profile.onboardingCompleted ? remote.profile : local.profile;

  return {
    version: local.version,
    profile,
    habits: unionById(remote.habits, local.habits, (r) => r),
    completions: dedupeCompletions([...remote.completions, ...local.completions]),
    attempts: unionById(remote.attempts, local.attempts, pickAttempt),
    sessions: unionById(remote.sessions, local.sessions, (r) => r),
    entries: unionById(remote.entries, local.entries, (r) => r),
    tombstones: [...remote.tombstones, ...local.tombstones],
    reports: unionById(remote.reports, local.reports, (r) => r),
    ...(local.timer ?? remote.timer ? { timer: local.timer ?? remote.timer } : {}),
  };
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
    state.sessions.length === 0
  );
}
