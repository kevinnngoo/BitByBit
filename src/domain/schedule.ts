import {
  addDays,
  eachDay,
  startOfWeek,
  weekdayOf,
  type LocalDate,
  type Weekday,
} from "@/lib/dates";
import type { Habit, Schedule, ScheduleEntry } from "./types";

/** The schedule that applied to `habit` on `date`. Schedule changes never rewrite earlier days. */
export function scheduleOn(habit: Pick<Habit, "scheduleHistory">, date: LocalDate): Schedule {
  const history = habit.scheduleHistory;
  let current = history[0].schedule;
  for (const entry of history) {
    if (entry.effectiveFrom <= date) current = entry.schedule;
    else break;
  }
  return current;
}

export function currentSchedule(habit: Pick<Habit, "scheduleHistory">): Schedule {
  return habit.scheduleHistory[habit.scheduleHistory.length - 1].schedule;
}

/**
 * Append a schedule change effective from `from`. Entries on or after `from`
 * are replaced (editing twice in one day keeps only the latest edit).
 */
export function withScheduleChange(
  history: ScheduleEntry[],
  schedule: Schedule,
  from: LocalDate,
): ScheduleEntry[] {
  const kept = history.filter((e) => e.effectiveFrom < from);
  const next = [...kept, { effectiveFrom: from, schedule }];
  return next.length > 0 ? next : [{ effectiveFrom: from, schedule }];
}

export type ScheduleKind = "fixed" | "flexible";

/** Fixed: specific days are expected. Flexible: any N days per week. */
export function scheduleKind(schedule: Schedule): ScheduleKind {
  return schedule.kind === "weeklyTarget" ? "flexible" : "fixed";
}

/** Whether a fixed schedule expects activity on `date`. Flexible schedules never pin a specific day. */
export function isFixedScheduledDay(schedule: Schedule, date: LocalDate): boolean {
  switch (schedule.kind) {
    case "daily":
      return true;
    case "weekdays":
      return schedule.days.includes(weekdayOf(date));
    case "weeklyTarget":
      return false;
  }
}

export function habitExistsOn(habit: Pick<Habit, "createdOn">, date: LocalDate): boolean {
  return date >= habit.createdOn;
}

export function weekRange(date: LocalDate, weekStartsOn: Weekday): { start: LocalDate; end: LocalDate } {
  const start = startOfWeek(date, weekStartsOn);
  return { start, end: addDays(start, 6) };
}

export function weekDays(date: LocalDate, weekStartsOn: Weekday): LocalDate[] {
  const { start, end } = weekRange(date, weekStartsOn);
  return eachDay(start, end);
}

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function describeSchedule(schedule: Schedule): string {
  switch (schedule.kind) {
    case "daily":
      return "Every day";
    case "weekdays": {
      const days = [...schedule.days].sort((a, b) => a - b);
      if (days.length === 7) return "Every day";
      if (days.join() === "1,2,3,4,5") return "Weekdays";
      if (days.join() === "0,6") return "Weekends";
      return days.map((d) => WEEKDAY_NAMES[d]).join(", ");
    }
    case "weeklyTarget":
      return schedule.timesPerWeek === 7
        ? "7 times a week"
        : `${schedule.timesPerWeek}× a week, any days`;
  }
}
