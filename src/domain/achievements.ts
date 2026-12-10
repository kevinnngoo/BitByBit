import { addDays, startOfWeek, type LocalDate } from "@/lib/dates";
import { effectiveCompletions } from "./credit";
import type { Question } from "@/content/schema";
import { attemptScore, topicPerformance } from "./challenge";
import { dayStatus, streakPeriods, weekProgress, type ProgressContext } from "./progress";
import { scheduleOn } from "./schedule";
import type { AppState, Habit } from "./types";

/**
 * A small set of achievements that reward the behaviors BitByBit cares about:
 * showing up, finishing, coming back. Derived from records like XP, so they
 * can't be farmed or lost.
 */

export interface Achievement {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  progress?: { current: number; target: number };
}

function capped(current: number, target: number) {
  return { current: Math.min(current, target), target };
}

/** Did any closed week meet the habit's plan? */
function hadSuccessfulWeek(habit: Habit, ctx: ProgressContext): boolean {
  const periods = streakPeriods(habit, ctx);
  if (scheduleOn(habit, ctx.today).kind === "weeklyTarget" && periods.some((p) => p.outcome === "hit")) return true;
  // Fixed schedules: every scheduled day in a finished week was done.
  const byWeek = new Map<LocalDate, boolean[]>();
  for (const p of periods) {
    const week = startOfWeek(p.start, ctx.weekStartsOn);
    if (addDays(week, 6) >= ctx.today || week < habit.createdOn) continue; // unfinished or partial first week
    byWeek.set(week, [...(byWeek.get(week) ?? []), p.outcome === "hit"]);
  }
  return [...byWeek.values()].some((days) => days.length > 0 && days.every(Boolean));
}

function cameBack(habit: Habit, ctx: ProgressContext): boolean {
  const periods = streakPeriods(habit, ctx);
  return periods.some((p, i) => i > 0 && p.outcome === "hit" && periods[i - 1].outcome === "miss");
}

export function computeAchievements(state: AppState, ctx: ProgressContext, bank: readonly Question[]): Achievement[] {
  const completions = effectiveCompletions(state);
  const habitDays = new Set(completions.map((c) => `${c.habitId}|${c.date}`));
  const activeDays = new Set(completions.map((c) => c.date));
  const dailies = state.attempts.filter((a) => a.kind === "daily" && a.completedAt);
  const anyFull = completions.some((c) => c.level === "full");

  let planned = 0;
  for (const key of habitDays) {
    const [habitId, date] = key.split("|");
    const habit = state.habits.find((h) => h.id === habitId);
    if (habit && !dayStatus(habit, date, ctx).optional) planned++;
  }

  const strongTopics = [...topicPerformance(state.attempts, bank).values()].filter((t) => t.standing === "strong").length;

  return [
    { id: "first-bit", title: "First Bit", description: "Complete any habit for the first time.", earned: habitDays.size > 0 },
    { id: "first-challenge", title: "Hello, World", description: "Finish your first daily challenge.", earned: dailies.length > 0 },
    { id: "full-day", title: "Full Byte", description: "Hit a full goal, not just the minimum.", earned: anyFull },
    {
      id: "seven-planned",
      title: "Seven Bits",
      description: "Complete seven planned habit-days.",
      earned: planned >= 7,
      progress: capped(planned, 7),
    },
    {
      id: "first-week",
      title: "Full Week",
      description: "Finish a week having done everything you planned for a habit.",
      earned: state.habits.some((h) => hadSuccessfulWeek(h, ctx)),
    },
    {
      id: "comeback",
      title: "Never Miss Twice",
      description: "Get back on track right after missing a planned day.",
      earned: state.habits.some((h) => cameBack(h, ctx)),
    },
    {
      id: "perfect",
      title: "Clean Compile",
      description: "Get every question right in a daily challenge.",
      earned: dailies.some((a) => {
        const s = attemptScore(a);
        return s.correct === s.total;
      }),
    },
    { id: "focus", title: "Deep Work", description: "Log a coding session of 25 minutes or more.", earned: state.sessions.some((s) => s.durationMinutes >= 25) },
    {
      id: "topic-strong",
      title: "Leveled Up",
      description: "Reach a Strong standing in any topic.",
      earned: strongTopics > 0,
    },
    {
      id: "thirty-days",
      title: "Thirty Days",
      description: "Show up on 30 different days.",
      earned: activeDays.size >= 30,
      progress: capped(activeDays.size, 30),
    },
  ];
}

export interface WeekRecap {
  done: number;
  planned: number;
}

/** Planned vs. done across active habits for this week and last week. */
export function weeklyRecap(state: AppState, ctx: ProgressContext): { thisWeek: WeekRecap; lastWeek: WeekRecap } {
  const active = state.habits.filter((h) => !h.archived);
  const lastWeekEnd = addDays(startOfWeek(ctx.today, ctx.weekStartsOn), -1);
  const sum = (c: ProgressContext): WeekRecap =>
    active.reduce(
      (acc, h) => {
        if (h.createdOn > c.today) return acc;
        const w = weekProgress(h, c);
        return { done: acc.done + Math.min(w.done, w.target), planned: acc.planned + w.target };
      },
      { done: 0, planned: 0 },
    );
  return { thisWeek: sum(ctx), lastWeek: sum({ ...ctx, today: lastWeekEnd }) };
}
