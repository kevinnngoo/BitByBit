import { addDays, eachDay, startOfWeek, type LocalDate, type Weekday } from "@/lib/dates";
import { effectiveCompletions } from "@/domain/credit";
import { indexCompletions } from "@/domain/completions";
import { dayStatus, type ProgressContext } from "@/domain/progress";
import type { AppState, CompletionLevel, Habit } from "@/domain/types";

/**
 * Bit Calendar data. Each day becomes one cell. A minimum completion is one
 * bit and a full completion is two, so intensity reflects real effort, while
 * the cell's shape (partial vs solid) shows whether any full goal was met.
 */

export interface DayEntry {
  habitId: string;
  habitName: string;
  level: CompletionLevel;
  optional: boolean;
}

export interface CalendarDay {
  date: LocalDate;
  future: boolean;
  bits: number;
  /** 0–4 intensity bucket. */
  intensity: 0 | 1 | 2 | 3 | 4;
  hasFull: boolean;
  entries: DayEntry[];
  /** Habits that were specifically scheduled and not done (past days only). */
  missed: string[];
  /** Habits still scheduled today/upcoming and not done. */
  pending: string[];
}

export interface CalendarWeek {
  start: LocalDate;
  days: CalendarDay[];
}

export function intensityFor(bits: number): CalendarDay["intensity"] {
  if (bits <= 0) return 0;
  if (bits === 1) return 1;
  if (bits === 2) return 2;
  if (bits <= 4) return 3;
  return 4;
}

export function buildCalendar(params: {
  state: Pick<AppState, "completions"> & Partial<Pick<AppState, "sessions" | "entries">>;
  habits: Habit[];
  today: LocalDate;
  weekStartsOn: Weekday;
  weeks: number;
}): CalendarWeek[] {
  const { habits, today, weekStartsOn, weeks } = params;
  const ctx: ProgressContext = { index: indexCompletions(
      effectiveCompletions({ habits, completions: params.state.completions, sessions: params.state.sessions ?? [], entries: params.state.entries ?? [] }),
    ), today, weekStartsOn };
  const lastWeekStart = startOfWeek(today, weekStartsOn);
  const firstWeekStart = addDays(lastWeekStart, -7 * (weeks - 1));

  const out: CalendarWeek[] = [];
  for (let w = 0; w < weeks; w++) {
    const start = addDays(firstWeekStart, w * 7);
    const days = eachDay(start, addDays(start, 6)).map((date): CalendarDay => {
      const future = date > today;
      const entries: DayEntry[] = [];
      const missed: string[] = [];
      const pending: string[] = [];
      if (!future) {
        for (const h of habits) {
          const s = dayStatus(h, date, ctx);
          if (s.level) entries.push({ habitId: h.id, habitName: h.name, level: s.level, optional: s.optional });
          else if (s.state === "missed") missed.push(h.name);
          else if (s.state === "pending" && date === today) pending.push(h.name);
        }
      }
      const bits = entries.reduce((n, e) => n + (e.level === "full" ? 2 : 1), 0);
      return {
        date,
        future,
        bits,
        intensity: intensityFor(bits),
        hasFull: entries.some((e) => e.level === "full"),
        entries,
        missed,
        pending,
      };
    });
    out.push({ start, days });
  }
  return out;
}

export function describeDay(day: CalendarDay, formatted: string): string {
  if (day.future) return `${formatted}: upcoming`;
  const parts: string[] = [];
  if (day.entries.length === 0) parts.push("no activity");
  else
    parts.push(
      day.entries.map((e) => `${e.habitName} ${e.level === "full" ? "full goal" : "minimum"}`).join(", "),
    );
  if (day.missed.length) parts.push(`missed ${day.missed.join(", ")}`);
  return `${formatted}: ${parts.join("; ")}`;
}
