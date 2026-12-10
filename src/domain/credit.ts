import type { LocalDate } from "@/lib/dates";
import type { AppState, Completion, CompletionLevel, CreditLevel } from "./types";

/**
 * Goal credit from journal entries and coding sessions.
 *
 * Each entry/session stores the `credit` it earned when last saved inside the backfill window. The
 * day's credit is derived here, at read time, as the best credit of that day's records, so merging
 * devices never has to recompute anything and credit earned on any device survives.
 */

export type EffectiveSource = Completion["source"] | "entry" | "session";
export type EffectiveCompletion = Omit<Completion, "source"> & { source: EffectiveSource };

const RANK: Record<CreditLevel, number> = { none: 0, minimum: 1, full: 2 };

export function maxCredit(a: CreditLevel, b: CreditLevel): CreditLevel {
  return RANK[a] >= RANK[b] ? a : b;
}

export function minCredit(a: CreditLevel, b: CreditLevel): CreditLevel {
  return RANK[a] <= RANK[b] ? a : b;
}

export function toCompletionLevel(c: CreditLevel): CompletionLevel | null {
  return c === "none" ? null : c;
}

interface Credited {
  date: LocalDate;
  credit?: CreditLevel;
  updatedAt?: string;
  createdAt: string;
}

function virtual(habitId: string, source: "entry" | "session", records: Credited[]): EffectiveCompletion[] {
  const byDate = new Map<LocalDate, { level: CreditLevel; at: string }>();
  for (const r of records) {
    const prev = byDate.get(r.date);
    const level = maxCredit(prev?.level ?? "none", r.credit ?? "none");
    const at = [prev?.at ?? "", r.updatedAt ?? r.createdAt].sort().at(-1)!;
    byDate.set(r.date, { level, at });
  }
  const out: EffectiveCompletion[] = [];
  for (const [date, { level, at }] of byDate) {
    const l = toCompletionLevel(level);
    if (l) out.push({ id: `${source}:${habitId}:${date}`, habitId, date, level: l, source, createdAt: at, updatedAt: at });
  }
  return out;
}

/** Stored completions plus the credit carried by entries and sessions. Every statistic reads this. */
export function effectiveCompletions(state: Pick<AppState, "habits" | "completions" | "sessions" | "entries">): EffectiveCompletion[] {
  const out: EffectiveCompletion[] = [...state.completions];
  const habitIds = new Set(state.habits.map((h) => h.id));
  const coding = state.habits.find((h) => h.track === "coding" && !h.archived) ?? state.habits.find((h) => h.track === "coding");
  if (coding) out.push(...virtual(coding.id, "session", state.sessions));
  const entriesByHabit = new Map<string, Credited[]>();
  for (const e of state.entries) {
    if (!habitIds.has(e.habitId)) continue;
    const list = entriesByHabit.get(e.habitId);
    if (list) list.push(e);
    else entriesByHabit.set(e.habitId, [e]);
  }
  for (const [habitId, list] of entriesByHabit) out.push(...virtual(habitId, "entry", list));
  return out;
}
