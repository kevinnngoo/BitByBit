import { QUESTIONS } from "@/content/bank";
import type { LanguageId } from "@/content/languages";
import { addDays, diffDays, eachDay, startOfWeek, type LocalDate, type Weekday } from "@/lib/dates";
import { attemptScore } from "./challenge";
import { indexCompletions, levelOn } from "./completions";
import { effectiveCompletions, goalMetric } from "./credit";
import { consistency, streakInfo, type Consistency, type ProgressContext } from "./progress";
import type { AppState, CodingSession, CompletionLevel, Habit, HabitEntry } from "./types";

/** Review ranges on a habit page. Numbers are days ending today; "all" is lifetime. */
export type StatRange = 7 | 30 | 90 | 365 | "all";

type JournalRecord = HabitEntry | CodingSession;

export interface HabitStats {
  /** Days with any credit or any journal record. */
  daysLogged: number;
  /** Sum of the habit's amount (pages, units), when it has one. */
  total?: { value: number; unit: string };
  minutes: number;
  records: number;
  /** Distinct titles (books, workout types) in range. */
  titles: string[];
  latestTitle?: string;
  consistency: Consistency;
  currentStreak: number;
  bestStreak: number;
  streakUnit: "day" | "week";
  buckets: { label: string; value: number }[];
}

function recordsFor(state: AppState, habit: Habit): JournalRecord[] {
  return habit.track === "coding" ? state.sessions : state.entries.filter((e) => e.habitId === habit.id);
}

function firstDay(state: AppState, habit: Habit, today: LocalDate): LocalDate {
  return recordsFor(state, habit).reduce((min, r) => (r.date < min ? r.date : min), habit.createdOn < today ? habit.createdOn : today);
}

function rangeStart(state: AppState, habit: Habit, range: StatRange, today: LocalDate): LocalDate {
  return range === "all" ? firstDay(state, habit, today) : addDays(today, -(range - 1));
}

function usesQuantity(habit: Habit): boolean {
  return habit.category === "reading" || (habit.category === "custom" && !!habit.unit);
}

export function habitStats(state: AppState, habit: Habit, range: StatRange, today: LocalDate, weekStartsOn: Weekday): HabitStats {
  const from = rangeStart(state, habit, range, today);
  const ctx: ProgressContext = { index: indexCompletions(effectiveCompletions(state)), today, weekStartsOn };
  const records = recordsFor(state, habit).filter((r) => r.date >= from && r.date <= today);
  const metric = (r: JournalRecord) => goalMetric(habit, r) ?? 0;

  const days = new Set(records.map((r) => r.date));
  for (const d of eachDay(from, today)) if (levelOn(ctx.index, habit.id, d)) days.add(d);

  const titled = records.filter((r): r is HabitEntry => "title" in r && !!r.title);
  const latest = [...recordsFor(state, habit)]
    .filter((r): r is HabitEntry => "title" in r && !!r.title)
    .sort((a, b) => (a.date + a.createdAt < b.date + b.createdAt ? 1 : -1))[0];
  const streak = streakInfo(habit, ctx);
  const spanDays = Math.min(diffDays(from, today) + 1, 3650);

  return {
    daysLogged: days.size,
    total: usesQuantity(habit) ? { value: records.reduce((s, r) => s + ("quantity" in r ? r.quantity ?? 0 : 0), 0), unit: habit.unit ?? "pages" } : undefined,
    minutes: records.reduce((s, r) => s + (r.durationMinutes ?? 0), 0),
    records: records.length,
    titles: [...new Set(titled.map((r) => r.title!))],
    latestTitle: latest?.title,
    consistency: consistency(habit, ctx, spanDays),
    currentStreak: streak.current,
    bestStreak: streak.longest,
    streakUnit: streak.unit,
    buckets: bucketize(records, metric, from, today, range, weekStartsOn),
  };
}

function bucketize(
  records: JournalRecord[],
  metric: (r: JournalRecord) => number,
  from: LocalDate,
  today: LocalDate,
  range: StatRange,
  weekStartsOn: Weekday,
): { label: string; value: number }[] {
  const keyOf =
    range === 7 || range === 30
      ? (d: LocalDate) => d
      : range === "all"
        ? (d: LocalDate) => d.slice(0, 7)
        : (d: LocalDate) => startOfWeek(d, weekStartsOn);
  const buckets = new Map<string, number>();
  for (const d of eachDay(from, today)) if (!buckets.has(keyOf(d))) buckets.set(keyOf(d), 0);
  for (const r of records) buckets.set(keyOf(r.date), (buckets.get(keyOf(r.date)) ?? 0) + metric(r));
  return [...buckets].map(([label, value]) => ({ label, value }));
}

export interface JournalDay {
  date: LocalDate;
  level: CompletionLevel | null;
  records: JournalRecord[];
  /** Programming only: that day's daily challenge. */
  challenge?: { language: LanguageId; correct: number; total: number; topics: string[] };
}

/** Days with anything to show, newest first. */
export function journalDays(state: AppState, habit: Habit, today: LocalDate, limit = 120): JournalDay[] {
  const index = indexCompletions(effectiveCompletions(state));
  const byDate = new Map<LocalDate, JournalRecord[]>();
  const touch = (d: LocalDate) => {
    if (d <= today && !byDate.has(d)) byDate.set(d, []);
  };
  for (const r of recordsFor(state, habit)) {
    touch(r.date);
    byDate.get(r.date)?.push(r);
  }
  for (const c of state.completions) if (c.habitId === habit.id) touch(c.date);
  const challenges = new Map<LocalDate, JournalDay["challenge"]>();
  if (habit.track === "coding") {
    const topicOf = new Map(QUESTIONS.map((q) => [q.id, q.topic]));
    for (const a of state.attempts) {
      if (a.kind !== "daily" || !a.completedAt) continue;
      touch(a.date);
      const { correct, total } = attemptScore(a);
      challenges.set(a.date, { language: a.language, correct, total, topics: [...new Set(a.questionIds.map((q) => topicOf.get(q)).filter((t): t is string => !!t))] });
    }
  }
  return [...byDate.keys()]
    .sort((a, b) => (a < b ? 1 : -1))
    .slice(0, limit)
    .map((date) => ({
      date,
      level: levelOn(index, habit.id, date),
      records: byDate.get(date)!.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
      ...(challenges.has(date) ? { challenge: challenges.get(date) } : {}),
    }));
}

export interface ProgrammingSummary {
  minutes: number;
  sessions: number;
  challenges: number;
  questions: number;
  /** Share of answers correct, 0..1, or null with no answers. */
  accuracy: number | null;
  practice: number;
  projects: string[];
  minutesByLanguage: Partial<Record<LanguageId, number>>;
  topics: string[];
}

export function programmingSummary(state: AppState, range: StatRange, today: LocalDate): ProgrammingSummary {
  const coding = state.habits.find((h) => h.track === "coding");
  const from = coding ? rangeStart(state, coding, range, today) : addDays(today, -3650);
  const inRange = (d: LocalDate) => d >= from && d <= today;
  const sessions = state.sessions.filter((s) => inRange(s.date));
  const attempts = state.attempts.filter((a) => inRange(a.date) && a.completedAt);
  const answers = attempts.flatMap((a) => a.answers);
  const topicOf = new Map(QUESTIONS.map((q) => [q.id, q.topic]));
  const minutesByLanguage: Partial<Record<LanguageId, number>> = {};
  for (const s of sessions) if (s.language) minutesByLanguage[s.language] = (minutesByLanguage[s.language] ?? 0) + s.durationMinutes;
  return {
    minutes: sessions.reduce((n, s) => n + s.durationMinutes, 0),
    sessions: sessions.length,
    challenges: attempts.filter((a) => a.kind === "daily").length,
    questions: answers.length,
    accuracy: answers.length ? answers.filter((a) => a.correct).length / answers.length : null,
    practice: attempts.filter((a) => a.kind !== "daily").length,
    projects: [...new Set(sessions.map((s) => s.project?.trim()).filter((p): p is string => !!p))],
    minutesByLanguage,
    topics: [...new Set(answers.map((a) => topicOf.get(a.questionId)).filter((t): t is string => !!t))],
  };
}
