import { diffDays, type LocalDate } from "@/lib/dates";
import type { AppState, Completion, CompletionLevel, CreditLevel, Habit } from "./types";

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

/** How far back logging still earns goal credit, streaks and XP. Older activity is recorded, not rewarded. */
export const BACKFILL_DAYS = 7;

/** The amount that counts toward a habit's goals: pages/units for reading and unit-based habits, minutes otherwise. */
export function goalMetric(habit: Habit, r: { quantity?: number; durationMinutes?: number }): number | undefined {
  const usesQuantity = habit.category === "reading" || (habit.category === "custom" && !!habit.unit);
  return usesQuantity ? r.quantity : r.durationMinutes;
}

function amountLevel(habit: Habit, sum: number): CreditLevel {
  if (habit.fullGoal?.amount !== undefined && sum >= habit.fullGoal.amount) return "full";
  if (habit.minimumGoal.amount !== undefined && sum >= habit.minimumGoal.amount) return "minimum";
  return "none";
}

export interface CreditRecord {
  counts?: CreditLevel;
  credit?: CreditLevel;
  quantity?: number;
  durationMinutes?: number;
}

/** A day's level from its records: the best "Counts as", or what the summed amounts reach. Notes never count. */
export function dayLevel(habit: Habit, records: readonly CreditRecord[]): CreditLevel {
  let level: CreditLevel = "none";
  let sum = 0;
  for (const r of records) {
    const counts = r.counts ?? "minimum";
    if (counts === "none") continue;
    level = maxCredit(level, counts);
    sum += goalMetric(habit, r) ?? 0;
  }
  return maxCredit(level, amountLevel(habit, sum));
}

/** What the entry form pre-selects for "Counts as". Without an amount or amount-based goals: Min. */
export function suggestedCounts(habit: Habit, dayRecords: readonly CreditRecord[], draft: { quantity?: number; durationMinutes?: number }): CreditLevel {
  const metric = goalMetric(habit, draft);
  const hasAmounts = habit.minimumGoal.amount !== undefined || habit.fullGoal?.amount !== undefined;
  if (metric === undefined || !hasAmounts) return "minimum";
  const others = dayRecords.filter((r) => (r.counts ?? "minimum") !== "none").reduce((s, r) => s + (goalMetric(habit, r) ?? 0), 0);
  return amountLevel(habit, others + metric);
}

export function inCreditWindow(habit: Habit, date: LocalDate, today: LocalDate): boolean {
  return date <= today && date >= habit.createdOn && diffDays(date, today) <= BACKFILL_DAYS;
}

/**
 * Credit for every record of one habit-day. Inside the window each record gets the day's level; outside
 * it a record's credit can only go down (a deletion or correction), never up, so old days can't be farmed.
 */
export function applyDayCredit<T extends CreditRecord>(habit: Habit, records: readonly T[], date: LocalDate, today: LocalDate): T[] {
  const level = dayLevel(habit, records);
  const open = inCreditWindow(habit, date, today);
  return records.map((r) => {
    const credit = open ? level : minCredit(r.credit ?? "none", level);
    return credit === (r.credit ?? "none") ? r : { ...r, credit };
  });
}
