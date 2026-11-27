import { addDays, eachDay, startOfWeek, type LocalDate, type Weekday } from "@/lib/dates";
import { levelOn, type CompletionIndex } from "./completions";
import { habitExistsOn, isFixedScheduledDay, scheduleOn } from "./schedule";
import type { CompletionLevel, Habit } from "./types";

/**
 * Progress calculations. All functions are pure and take `today` explicitly,
 * so they're deterministic and easy to test across date boundaries.
 */

export type DayState =
  | "inactive" //      before the habit existed
  | "full" //          full goal completed
  | "minimum" //       minimum goal completed
  | "pending" //       scheduled today or later, not yet done
  | "missed" //        fixed schedule, scheduled in the past, not done
  | "open" //          flexible schedule, weekly target not yet met, nothing logged
  | "rest"; //         not scheduled (fixed) or weekly target already met (flexible)

export interface DayStatus {
  state: DayState;
  level: CompletionLevel | null;
  /** True when activity was logged on a day that wasn't specifically scheduled. */
  optional: boolean;
}

export interface ProgressContext {
  index: CompletionIndex;
  today: LocalDate;
  weekStartsOn: Weekday;
}

/** Distinct completed days for a habit within [from, to]. */
export function completedDaysBetween(
  habit: Habit,
  from: LocalDate,
  to: LocalDate,
  index: CompletionIndex,
): number {
  let n = 0;
  for (const d of eachDay(from, to)) if (levelOn(index, habit.id, d)) n++;
  return n;
}

export function dayStatus(habit: Habit, date: LocalDate, ctx: ProgressContext): DayStatus {
  if (!habitExistsOn(habit, date)) return { state: "inactive", level: null, optional: false };

  const level = levelOn(ctx.index, habit.id, date);
  const schedule = scheduleOn(habit, date);

  if (schedule.kind === "weeklyTarget") {
    if (level) return { state: level, level, optional: false };
    const weekStart = startOfWeek(date, ctx.weekStartsOn);
    const doneThisWeek = completedDaysBetween(habit, weekStart, addDays(weekStart, 6), ctx.index);
    if (doneThisWeek >= schedule.timesPerWeek) return { state: "rest", level: null, optional: false };
    return { state: date >= ctx.today ? "pending" : "open", level: null, optional: false };
  }

  const scheduled = isFixedScheduledDay(schedule, date);
  if (level) return { state: level, level, optional: !scheduled };
  if (!scheduled) return { state: "rest", level: null, optional: false };
  return { state: date >= ctx.today ? "pending" : "missed", level: null, optional: false };
}

/** Whether `habit` should appear in today's list. */
export function isDueOn(habit: Habit, date: LocalDate, ctx: ProgressContext): boolean {
  const status = dayStatus(habit, date, ctx);
  return status.state !== "inactive" && status.state !== "rest";
}

// ---------------------------------------------------------------------------
// Streaks
// ---------------------------------------------------------------------------

export type Outcome = "hit" | "miss" | "pending";

export interface Period {
  outcome: Outcome;
  start: LocalDate;
}

/**
 * Sequence of streak periods from the habit's creation to today.
 * Fixed schedules: one period per scheduled day.
 * Flexible schedules: one period per week (hit when the target was reached).
 * A schedule change mid-history is respected: each day/week uses the schedule active then.
 */
export function streakPeriods(habit: Habit, ctx: ProgressContext): Period[] {
  const periods: Period[] = [];
  if (ctx.today < habit.createdOn) return periods;

  let day = habit.createdOn;
  while (day <= ctx.today) {
    const schedule = scheduleOn(habit, day);
    if (schedule.kind === "weeklyTarget") {
      const weekStart = startOfWeek(day, ctx.weekStartsOn);
      const weekEnd = addDays(weekStart, 6);
      const countFrom = day; // first week may be partial (habit created mid-week)
      const done = completedDaysBetween(habit, countFrom, weekEnd < ctx.today ? weekEnd : ctx.today, ctx.index);
      const available = Math.min(7, eachDay(countFrom, weekEnd).length);
      const target = Math.min(schedule.timesPerWeek, available);
      let outcome: Outcome;
      if (done >= target) outcome = "hit";
      else if (weekEnd >= ctx.today) outcome = "pending";
      else outcome = "miss";
      periods.push({ outcome, start: weekStart });
      day = addDays(weekEnd, 1);
      continue;
    }

    if (isFixedScheduledDay(schedule, day)) {
      const level = levelOn(ctx.index, habit.id, day);
      periods.push({ outcome: level ? "hit" : day === ctx.today ? "pending" : "miss", start: day });
    }
    day = addDays(day, 1);
  }
  return periods;
}

export interface StreakInfo {
  current: number;
  longest: number;
  unit: "day" | "week";
  /** The last closed period was missed: time for a gentle "never miss twice" nudge. */
  missedLast: boolean;
}

export function streakInfo(habit: Habit, ctx: ProgressContext): StreakInfo {
  const periods = streakPeriods(habit, ctx);
  const unit = scheduleOn(habit, ctx.today).kind === "weeklyTarget" ? "week" : "day";

  let longest = 0;
  let run = 0;
  for (const p of periods) {
    if (p.outcome === "hit") {
      run++;
      longest = Math.max(longest, run);
    } else if (p.outcome === "miss") {
      run = 0;
    }
  }

  // Current streak: trailing hits; a pending (in-progress) period at the end doesn't break it.
  let current = 0;
  let i = periods.length - 1;
  if (i >= 0 && periods[i].outcome === "pending") i--;
  const lastClosed = i >= 0 ? periods[i] : undefined;
  for (; i >= 0 && periods[i].outcome === "hit"; i--) current++;

  return { current, longest, unit, missedLast: lastClosed?.outcome === "miss" };
}

// ---------------------------------------------------------------------------
// Consistency
// ---------------------------------------------------------------------------

export interface Consistency {
  credited: number;
  opportunities: number;
  /** credited / opportunities, or null when there's nothing to measure yet. */
  ratio: number | null;
}

/**
 * Rolling consistency over the last `days` days (default 28).
 * - Fixed schedules: completed scheduled days ÷ scheduled days. Today only
 *   counts once it's done, so an unfinished today never lowers the score.
 * - Flexible schedules: per week, completions are capped at the target. The
 *   current week only counts what's been done so far.
 * - Unscheduled days are excluded; optional extra activity can't push past 100%.
 */
export function consistency(habit: Habit, ctx: ProgressContext, days = 28): Consistency {
  const windowStart = maxDate(addDays(ctx.today, -(days - 1)), habit.createdOn);
  let credited = 0;
  let opportunities = 0;
  if (windowStart > ctx.today) return { credited, opportunities, ratio: null };

  let day = windowStart;
  while (day <= ctx.today) {
    const schedule = scheduleOn(habit, day);
    if (schedule.kind === "weeklyTarget") {
      const weekEnd = addDays(startOfWeek(day, ctx.weekStartsOn), 6);
      const end = weekEnd < ctx.today ? weekEnd : ctx.today;
      const done = completedDaysBetween(habit, day, end, ctx.index);
      const availableDays = eachDay(day, weekEnd).length;
      const target = Math.min(schedule.timesPerWeek, availableDays);
      const got = Math.min(done, target);
      credited += got;
      opportunities += weekEnd < ctx.today ? target : got;
      day = addDays(weekEnd, 1);
      continue;
    }
    if (isFixedScheduledDay(schedule, day)) {
      const done = levelOn(ctx.index, habit.id, day) !== null;
      if (day < ctx.today || done) {
        opportunities++;
        if (done) credited++;
      }
    }
    day = addDays(day, 1);
  }
  return { credited, opportunities, ratio: opportunities > 0 ? credited / opportunities : null };
}

/** Combine several habits' consistency into one overall figure. */
export function combinedConsistency(items: Consistency[]): Consistency {
  const credited = items.reduce((s, c) => s + c.credited, 0);
  const opportunities = items.reduce((s, c) => s + c.opportunities, 0);
  return { credited, opportunities, ratio: opportunities > 0 ? credited / opportunities : null };
}

// ---------------------------------------------------------------------------
// This week
// ---------------------------------------------------------------------------

export interface WeekProgress {
  done: number;
  /** Expected completions this week (target for flexible, scheduled days for fixed). */
  target: number;
  days: { date: LocalDate; status: DayStatus }[];
}

export function weekProgress(habit: Habit, ctx: ProgressContext): WeekProgress {
  const start = startOfWeek(ctx.today, ctx.weekStartsOn);
  const days = eachDay(start, addDays(start, 6)).map((date) => ({
    date,
    status: dayStatus(habit, date, ctx),
  }));
  const schedule = scheduleOn(habit, ctx.today);
  const done = days.filter((d) => d.status.level).length;
  const target =
    schedule.kind === "weeklyTarget"
      ? schedule.timesPerWeek
      : days.filter((d) => d.status.state !== "inactive" && isFixedScheduledDay(scheduleOn(habit, d.date), d.date)).length;
  return { done, target, days };
}

function maxDate(a: LocalDate, b: LocalDate): LocalDate {
  return a > b ? a : b;
}
