import { addDays, type LocalDate } from "@/lib/dates";
import type { ChallengeAttempt } from "./types";

/**
 * Spaced review. A question comes back just as it's likely to be fading, and the gap grows each
 * time it's remembered. The schedule is worked out from answer history and never stored, so it
 * can't drift and it applies to people's existing progress straight away.
 */

/** Days until the next review, by step. After the last one the question counts as learned. */
export const REVIEW_GAPS = [1, 3, 7, 16, 35] as const;
/** Someone who gets a question right the first time already knew it, so the first check is a week later. */
const FIRST_TRY_STEP = 2;

export interface ReviewState {
  /** The day the question is due, or null once it's learned. */
  dueOn: LocalDate | null;
  /** Whether the latest answer was wrong. */
  missed: boolean;
}

interface DatedAnswer {
  questionId: string;
  correct: boolean;
  date: LocalDate;
  at: string;
}

function answersInOrder(attempts: readonly ChallengeAttempt[]): DatedAnswer[] {
  return attempts
    .flatMap((a) => a.answers.map((x) => ({ questionId: x.questionId, correct: x.correct, date: a.date, at: x.answeredAt })))
    .sort((a, b) => a.date.localeCompare(b.date) || a.at.localeCompare(b.at));
}

export function reviewSchedule(attempts: readonly ChallengeAttempt[]): Map<string, ReviewState> {
  const steps = new Map<string, ReviewState & { step: number }>();
  for (const { questionId, correct, date } of answersInOrder(attempts)) {
    const prev = steps.get(questionId);
    let step: number;
    if (!correct) step = 0;
    else if (!prev) step = FIRST_TRY_STEP;
    else if (prev.dueOn === null || date < prev.dueOn) {
      // Right again before it was due. That shows short-term memory, so the plan stays as it was.
      steps.set(questionId, { ...prev, missed: false });
      continue;
    } else step = prev.step + 1;
    steps.set(questionId, { step, missed: !correct, dueOn: step < REVIEW_GAPS.length ? addDays(date, REVIEW_GAPS[step]) : null });
  }
  return new Map([...steps].map(([id, { dueOn, missed }]) => [id, { dueOn, missed }]));
}

/** Questions due today or earlier: missed ones first, then the most overdue. */
export function dueReviews(attempts: readonly ChallengeAttempt[], today: LocalDate): string[] {
  return [...reviewSchedule(attempts)]
    .flatMap(([id, r]) => (r.dueOn !== null && r.dueOn <= today ? [{ id, dueOn: r.dueOn, missed: r.missed }] : []))
    .sort((a, b) => Number(b.missed) - Number(a.missed) || a.dueOn.localeCompare(b.dueOn) || a.id.localeCompare(b.id))
    .map((r) => r.id);
}

/** Whether a question in this attempt had already been answered on an earlier day. */
export function isReviewIn(attempts: readonly ChallengeAttempt[], attempt: ChallengeAttempt, questionId: string): boolean {
  return attempts.some((a) => a.date < attempt.date && a.answers.some((x) => x.questionId === questionId));
}
