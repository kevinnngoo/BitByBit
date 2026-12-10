import type { LocalDate } from "@/lib/dates";
import { indexCompletions, levelOn } from "./completions";
import { effectiveCompletions } from "./credit";
import type { AppState } from "./types";

/**
 * XP is derived from what the user actually did, never stored as a running
 * total. That makes rewards idempotent by construction:
 * - replaying or refreshing a challenge can't award it twice (one daily attempt per date),
 * - logging, undoing and re-logging a habit nets the same XP as logging it once,
 * - upgrading minimum → full adds only the difference.
 */
export const XP_RULES = {
  dailyChallengeComplete: 20,
  perCorrectAnswer: 2,
  /** Practice/review sessions: small reward, capped per day so it can't be farmed. */
  practiceSession: 5,
  practiceSessionsPerDay: 2,
  habitMinimum: 10,
  habitFull: 15,
} as const;

export interface XpBreakdown {
  challenges: number;
  practice: number;
  habits: number;
  total: number;
}

export function computeXp(state: Pick<AppState, "attempts" | "completions" | "habits" | "sessions" | "entries">): XpBreakdown {
  let challenges = 0;
  let practice = 0;
  const practicePerDay = new Map<LocalDate, number>();

  const seenDaily = new Set<string>();
  for (const a of state.attempts) {
    if (!a.completedAt) continue;
    if (a.kind === "daily") {
      // One daily reward per local date, whatever language it was in (and duplicate ids never pay twice).
      if (seenDaily.has(a.date)) continue;
      seenDaily.add(a.date);
      const correct = a.answers.filter((x) => x.correct).length;
      challenges += XP_RULES.dailyChallengeComplete + correct * XP_RULES.perCorrectAnswer;
    } else {
      const n = practicePerDay.get(a.date) ?? 0;
      if (n < XP_RULES.practiceSessionsPerDay) {
        practice += XP_RULES.practiceSession;
        practicePerDay.set(a.date, n + 1);
      }
    }
  }

  let habits = 0;
  const completions = effectiveCompletions(state);
  const index = indexCompletions(completions);
  const counted = new Set<string>();
  for (const c of completions) {
    const key = `${c.habitId}|${c.date}`;
    if (counted.has(key)) continue;
    counted.add(key);
    const level = levelOn(index, c.habitId, c.date);
    habits += level === "full" ? XP_RULES.habitFull : level === "minimum" ? XP_RULES.habitMinimum : 0;
  }

  return { challenges, practice, habits, total: challenges + practice + habits };
}

/** XP needed to reach `level` (level 1 starts at 0). Gentle quadratic curve: 0, 100, 300, 600, 1000… */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelInfo(xp: number): { level: number; current: number; next: number } {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return { level, current: xp - xpForLevel(level), next: xpForLevel(level + 1) - xpForLevel(level) };
}

/** XP a completed daily attempt is worth (shown in the summary). */
export function dailyChallengeXp(correct: number): number {
  return XP_RULES.dailyChallengeComplete + correct * XP_RULES.perCorrectAnswer;
}
