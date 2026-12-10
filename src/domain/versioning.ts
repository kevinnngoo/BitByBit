import type { ActionContext } from "./state";
import type { AppState, Tombstone, TombstoneKind, VersionMeta } from "./types";

/**
 * Record versions for sync. Every change to an editable record raises its `rev` (a per-record logical
 * counter). Deleting writes a tombstone. Merging keeps, per key, the greatest version under one fixed
 * total order (`compareVersions`), which makes the merge commutative, associative and idempotent.
 */

/** Content records are never re-created under the same id, so their deletion is final. */
export const FINAL_KINDS: ReadonlySet<TombstoneKind> = new Set(["entry", "session", "habit"]);

export function completionKey(c: { habitId: string; date: string; source: string }): string {
  return `${c.habitId}|${c.date}|${c.source}`;
}

export function nextMeta(prevRev: number, ctx: ActionContext): Required<VersionMeta> {
  return { rev: prevRev + 1, updatedAt: ctx.now, editedBy: ctx.deviceId };
}

/** The highest revision this state knows for a key, live or deleted. */
export function knownRev(state: Pick<AppState, "tombstones">, kind: TombstoneKind, key: string, live?: { rev?: number }): number {
  const t = state.tombstones.find((x) => x.kind === kind && x.key === key);
  return Math.max(live?.rev ?? 0, t?.rev ?? 0);
}

export function tombstoneFor(kind: TombstoneKind, key: string, prevRev: number, ctx: ActionContext): Tombstone {
  return { kind, key, rev: prevRev + 1, deletedAt: ctx.now, editedBy: ctx.deviceId };
}

/** A version of one key: either a live record or a tombstone. */
export type Versioned<T> =
  | { deleted: false; final: false; rev: number; at: string; by: string; record: T }
  | { deleted: true; final: boolean; rev: number; at: string; by: string; record: Tombstone };

export function liveVersion<T extends VersionMeta & { createdAt?: string }>(record: T): Versioned<T> {
  return { deleted: false, final: false, rev: record.rev ?? 0, at: record.updatedAt ?? record.createdAt ?? "", by: record.editedBy ?? "", record };
}

export function deletedVersion(t: Tombstone): Versioned<never> {
  return { deleted: true, final: FINAL_KINDS.has(t.kind), rev: t.rev, at: t.deletedAt, by: t.editedBy, record: t };
}

/** Canonical JSON (sorted keys), the last tiebreak between versions with identical metadata. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

const cmp = (a: string | number, b: string | number) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Total order on versions of the same key, highest wins:
 * final deletion > higher rev > deletion at the same rev > later time > device id > canonical JSON.
 * Clocks only decide between concurrent edits at the same rev, never whether a deletion holds.
 */
export function compareVersions<T>(a: Versioned<T>, b: Versioned<T>): number {
  return (
    cmp(Number(a.final), Number(b.final)) ||
    cmp(a.rev, b.rev) ||
    cmp(Number(a.deleted), Number(b.deleted)) ||
    cmp(a.at, b.at) ||
    cmp(a.by, b.by) ||
    cmp(canonical(a.record), canonical(b.record))
  );
}

export function newest<T>(versions: Versioned<T>[]): Versioned<T> {
  return versions.reduce((best, v) => (compareVersions(v, best) > 0 ? v : best));
}
