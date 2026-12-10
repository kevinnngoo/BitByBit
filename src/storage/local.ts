import { createInitialState } from "@/domain/state";
import { appStateSchema, type AppState } from "@/domain/types";
import { dedupeCompletions } from "@/domain/completions";

/**
 * Versioned localStorage persistence for the guest prototype.
 *
 * The storage boundary is small on purpose: `parseStoredState` / `serializeState`
 * are pure, so a database-backed repository can replace localStorage later
 * without touching business logic.
 *
 * Invalid data is never silently thrown away: the raw value is copied to a
 * backup key and the UI is told so it can offer an export.
 */

export const STORAGE_KEY = "bitbybit:state";
export const BACKUP_PREFIX = "bitbybit:backup:";

export type LoadIssue = "corrupt" | "newer-version";

export interface LoadResult {
  state: AppState;
  issue?: LoadIssue;
}

type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

/** migrations[n] upgrades a version-n object to version n+1. */
const MIGRATIONS: Record<number, Migration> = {
  // v1 → v2 adds languages; every v1 value is already valid. Bumping the version
  // makes older app versions treat v2 data as "newer" instead of overwriting it.
  1: (raw) => ({ ...raw, version: 2 }),
  2: migrateV2toV3,
};

type Rec = Record<string, unknown>;
const LEVEL_RANK: Record<string, number> = { none: 0, minimum: 1, full: 2 };

/**
 * v2 → v3: journal entries and tombstones, sync metadata on habits/completions/sessions, and session
 * credit moved from stored `session` completions onto the sessions themselves (same derived level).
 */
function migrateV2toV3(raw: Rec): Rec {
  const legacy = (r: Rec, updatedAt: unknown) => ({ ...r, rev: 1, updatedAt, editedBy: "legacy" });
  const completions = Array.isArray(raw.completions) ? (raw.completions as Rec[]) : [];
  const sessionLevel = new Map<string, string>();
  for (const c of completions) {
    if (c.source !== "session") continue;
    const prev = sessionLevel.get(c.date as string);
    if (!prev || LEVEL_RANK[c.level as string] > LEVEL_RANK[prev]) sessionLevel.set(c.date as string, c.level as string);
  }
  const sessions = (Array.isArray(raw.sessions) ? (raw.sessions as Rec[]) : []).map((x) => {
    const credit = sessionLevel.get(x.date as string) ?? "none";
    // A session alone counts as Min; reaching the full minutes is worked out from the day's total.
    return { ...legacy(x, x.createdAt), counts: "minimum", credit };
  });
  return {
    ...raw,
    version: 3,
    habits: (Array.isArray(raw.habits) ? (raw.habits as Rec[]) : []).map((h) => legacy(h, h.createdAt)),
    completions: completions.filter((c) => c.source !== "session").map((c) => legacy(c, c.updatedAt ?? c.createdAt)),
    sessions,
    entries: [],
    tombstones: [],
  };
}

function migrate(raw: Record<string, unknown>, target: number): Record<string, unknown> | null {
  let current = raw;
  let version = typeof current.version === "number" ? current.version : 0;
  while (version < target) {
    const step = MIGRATIONS[version];
    if (!step) return null;
    current = step(current);
    version++;
  }
  return current;
}

export function parseStoredState(raw: string | null, now: string, timeZone: string): LoadResult {
  if (raw === null) return { state: createInitialState(now, timeZone) };

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { state: createInitialState(now, timeZone), issue: "corrupt" };
  }
  if (!json || typeof json !== "object") return { state: createInitialState(now, timeZone), issue: "corrupt" };

  const target = createInitialState(now, timeZone).version;
  const version = (json as { version?: unknown }).version;
  if (typeof version === "number" && version > target) {
    return { state: createInitialState(now, timeZone), issue: "newer-version" };
  }

  const migrated = migrate(json as Record<string, unknown>, target);
  const parsed = migrated ? appStateSchema.safeParse(migrated) : null;
  if (!parsed?.success) return { state: createInitialState(now, timeZone), issue: "corrupt" };

  const state = parsed.data;
  return { state: { ...state, completions: dedupeCompletions(state.completions) } };
}

export function serializeState(state: AppState): string {
  return JSON.stringify(state);
}

/** Browser-only helpers. */
export const localRepository = {
  read(): string | null {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  },
  write(state: AppState): boolean {
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeState(state));
      return true;
    } catch {
      return false; // quota exceeded or storage disabled
    }
  },
  backup(raw: string, now: string): void {
    try {
      window.localStorage.setItem(`${BACKUP_PREFIX}${now}`, raw);
    } catch {
      // Best effort. The original value is still in STORAGE_KEY until the next write.
    }
  },
  clear(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  },
};
