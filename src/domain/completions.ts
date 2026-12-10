import type { LocalDate } from "@/lib/dates";
import type { EffectiveCompletion } from "./credit";
import type { Completion, CompletionLevel, CompletionSource } from "./types";

const LEVEL_RANK: Record<CompletionLevel, number> = { minimum: 1, full: 2 };

export function maxLevel(
  a: CompletionLevel | null,
  b: CompletionLevel | null,
): CompletionLevel | null {
  if (!a) return b;
  if (!b) return a;
  return LEVEL_RANK[a] >= LEVEL_RANK[b] ? a : b;
}

/** Index completions by `habitId|date` for fast lookups. */
export type CompletionIndex = Map<string, EffectiveCompletion[]>;

const key = (habitId: string, date: LocalDate) => `${habitId}|${date}`;

export function indexCompletions(completions: readonly EffectiveCompletion[]): CompletionIndex {
  const index: CompletionIndex = new Map();
  for (const c of completions) {
    const k = key(c.habitId, c.date);
    const list = index.get(k);
    if (list) list.push(c);
    else index.set(k, [c]);
  }
  return index;
}

/** The effective level for a habit on a date: the best level across all sources. */
export function levelOn(index: CompletionIndex, habitId: string, date: LocalDate): CompletionLevel | null {
  let level: CompletionLevel | null = null;
  for (const c of index.get(key(habitId, date)) ?? []) level = maxLevel(level, c.level);
  return level;
}

export function completionsOn(index: CompletionIndex, habitId: string, date: LocalDate): EffectiveCompletion[] {
  return index.get(key(habitId, date)) ?? [];
}

export interface UpsertCompletionInput {
  habitId: string;
  date: LocalDate;
  source: CompletionSource;
  /** `null` removes this source's completion. */
  level: CompletionLevel | null;
  quantity?: number;
  note?: string;
  now: string;
  newId: () => string;
}

/**
 * Set (or clear) the completion for one (habit, date, source).
 * Never creates duplicates: an existing record is updated in place, which is
 * how a minimum completion gets upgraded to full without double counting.
 */
export function upsertCompletion(
  completions: readonly Completion[],
  input: UpsertCompletionInput,
): Completion[] {
  const { habitId, date, source, level, now } = input;
  const existing = completions.find(
    (c) => c.habitId === habitId && c.date === date && c.source === source,
  );

  if (level === null) {
    return existing ? completions.filter((c) => c !== existing) : [...completions];
  }

  if (existing) {
    const updated: Completion = {
      ...existing,
      level,
      quantity: input.quantity ?? existing.quantity,
      note: input.note ?? existing.note,
      updatedAt: now,
    };
    return completions.map((c) => (c === existing ? updated : c));
  }

  const created: Completion = {
    id: input.newId(),
    habitId,
    date,
    level,
    source,
    ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
    ...(input.note ? { note: input.note } : {}),
    createdAt: now,
    updatedAt: now,
  };
  return [...completions, created];
}

/** Collapse any duplicate (habit, date, source) records, keeping the best level. Used when loading data. */
export function dedupeCompletions(completions: readonly Completion[]): Completion[] {
  const byKey = new Map<string, Completion>();
  for (const c of completions) {
    const k = `${c.habitId}|${c.date}|${c.source}`;
    const prev = byKey.get(k);
    if (!prev || LEVEL_RANK[c.level] > LEVEL_RANK[prev.level]) byKey.set(k, c);
  }
  return [...byKey.values()];
}
