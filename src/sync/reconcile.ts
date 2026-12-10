import type { AppState } from "@/domain/types";
import { isEmptyState, mergeStates } from "./merge";

/** The minimal cloud API the sync logic needs. Implemented by Supabase in production and by fakes in tests. */
export interface CloudAdapter {
  load(): Promise<{ state: unknown; revision: number } | null>;
  /** Save if the stored revision equals `expectedRevision` (0 = first save). Returns the new revision. */
  save(state: AppState, expectedRevision: number): Promise<number>;
}

export class ConflictError extends Error {
  constructor() {
    super("revision conflict");
    this.name = "ConflictError";
  }
}

export class InvalidRemoteError extends Error {
  constructor() {
    super("The copy saved in your account couldn't be read");
    this.name = "InvalidRemoteError";
  }
}

/** The server refused a save from an older data format (this app is out of date). */
export class OutdatedAppError extends Error {
  constructor() {
    super("BitByBit was updated. Reload to keep syncing.");
    this.name = "OutdatedAppError";
  }
}

/** The account refused a save because the data is over its size limit. */
export class StateTooLargeError extends Error {
  constructor() {
    super("Your data is too large to sync to your account. It's still saved on this device. Export a copy from Profile to keep it safe.");
    this.name = "StateTooLargeError";
  }
}

/** What to tell the user when a sync fails. Offline needs no message: the status already says so. */
export function syncErrorMessage(e: unknown, online: boolean): string | undefined {
  if (e instanceof InvalidRemoteError || e instanceof OutdatedAppError || e instanceof StateTooLargeError) return e.message;
  if (!online) return undefined;
  return "Couldn't sync right now. Your progress is saved on this device and will sync later.";
}

export interface SyncResult {
  state: AppState;
  revision: number;
}

/**
 * Bring local and cloud into agreement.
 * - No cloud copy yet → upload local.
 * - Cloud unchanged since our last sync → upload local (it's newest).
 * - Cloud changed (another device, or first sign-in on this browser) → merge, then upload.
 * Never overwrites a cloud copy it couldn't read. Retries once on a concurrent save.
 */
export async function reconcile(
  local: AppState,
  lastRevision: number,
  adapter: CloudAdapter,
  parse: (raw: unknown) => AppState | null,
  /** Applied to merged results (e.g. re-crediting days that two devices' records now complete). */
  settle: (merged: AppState) => AppState = (m) => m,
  attempt = 0,
): Promise<SyncResult> {
  try {
    const remote = await adapter.load();
    if (!remote) {
      return { state: local, revision: await adapter.save(local, 0) };
    }
    const remoteState = parse(remote.state);
    if (!remoteState) throw new InvalidRemoteError();

    if (remote.revision === lastRevision) {
      return { state: local, revision: await adapter.save(local, remote.revision) };
    }
    const merged = settle(isEmptyState(local) ? remoteState : mergeStates(local, remoteState));
    return { state: merged, revision: await adapter.save(merged, remote.revision) };
  } catch (e) {
    if (e instanceof ConflictError && attempt < 1) return reconcile(local, lastRevision, adapter, parse, settle, attempt + 1);
    throw e;
  }
}

/** Push a local change. Falls back to a full reconcile if another device saved first. */
export async function push(
  local: AppState,
  lastRevision: number,
  adapter: CloudAdapter,
  parse: (raw: unknown) => AppState | null,
  settle: (merged: AppState) => AppState = (m) => m,
): Promise<SyncResult> {
  if (lastRevision > 0) {
    try {
      return { state: local, revision: await adapter.save(local, lastRevision) };
    } catch (e) {
      if (!(e instanceof ConflictError)) throw e;
    }
  }
  return reconcile(local, lastRevision, adapter, parse, settle);
}
