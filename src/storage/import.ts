import type { AppState } from "@/domain/types";
import { isEmptyState, mergeStates } from "@/sync/merge";
import { parseStoredState } from "./local";

export interface ImportCounts {
  habits: number;
  entries: number;
  sessions: number;
  attempts: number;
}

export type ImportResult = { ok: true; state: AppState; added: ImportCounts } | { ok: false; message: string };

const newIds = <T extends { id: string }>(before: T[], after: T[]) => {
  const had = new Set(before.map((x) => x.id));
  return after.filter((x) => !had.has(x.id)).length;
};

/**
 * Restore an exported backup by merging it into this device's data, the same way two devices sync:
 * nothing here is removed, newer edits win, and deletions stay deleted. Old backup formats are upgraded.
 */
export function importBackup(current: AppState, raw: string, now: string, timeZone: string): ImportResult {
  const parsed = parseStoredState(raw, now, timeZone);
  if (parsed.issue === "newer-version") {
    return { ok: false, message: "This backup comes from a newer version of BitByBit. Reload the app to update, then try again." };
  }
  if (parsed.issue) return { ok: false, message: "This file isn't a BitByBit backup, or it's damaged." };

  const state = isEmptyState(current) ? parsed.state : mergeStates(current, parsed.state);
  return {
    ok: true,
    state,
    added: {
      habits: newIds(current.habits, state.habits),
      entries: newIds(current.entries, state.entries),
      sessions: newIds(current.sessions, state.sessions),
      attempts: newIds(current.attempts, state.attempts),
    },
  };
}
