import { diffDays, type LocalDate } from "@/lib/dates";
import type { Question } from "@/content/schema";
import type { LanguageId } from "@/content/languages";
import type { Answer, ChallengeAttempt, ChallengeKind } from "./types";

export const DAILY_QUESTION_COUNT = 5;
export const PRACTICE_QUESTION_COUNT = 5;

// ---------------------------------------------------------------------------
// Deterministic randomness
// ---------------------------------------------------------------------------

export function hashString(input: string): number {
  // FNV-1a 32-bit
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function seededRandom(seed: number): () => number {
  // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const rand = seededRandom(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Answer history
// ---------------------------------------------------------------------------

export interface QuestionHistory {
  lastAnsweredOn: LocalDate;
  lastCorrect: boolean;
  attempts: number;
  correct: number;
}

/** Per-question history across all attempts, using the attempt's local date. */
export function questionHistory(attempts: readonly ChallengeAttempt[]): Map<string, QuestionHistory> {
  const ordered = [...attempts].sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1));
  const history = new Map<string, QuestionHistory>();
  for (const attempt of ordered) {
    const answers = [...attempt.answers].sort((a, b) => (a.answeredAt < b.answeredAt ? -1 : 1));
    for (const ans of answers) {
      const prev = history.get(ans.questionId);
      history.set(ans.questionId, {
        lastAnsweredOn: attempt.date,
        lastCorrect: ans.correct,
        attempts: (prev?.attempts ?? 0) + 1,
        correct: (prev?.correct ?? 0) + (ans.correct ? 1 : 0),
      });
    }
  }
  return history;
}

/** Questions whose most recent answer was wrong: candidates for mistake review. */
export function mistakeQuestionIds(attempts: readonly ChallengeAttempt[]): string[] {
  return [...questionHistory(attempts).entries()]
    .filter(([, h]) => !h.lastCorrect)
    .sort((a, b) => (a[1].lastAnsweredOn > b[1].lastAnsweredOn ? -1 : 1))
    .map(([id]) => id);
}

// ---------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------

export interface SelectionInput {
  bank: readonly Question[];
  /** Topic ids the user is studying. Empty means all topics. */
  topics: readonly string[];
  attempts: readonly ChallengeAttempt[];
  today: LocalDate;
  seed: string;
  count: number;
  /** Include at most this many due mistakes (light spaced repetition). */
  maxReview?: number;
  /** Max questions from a single topic, to keep sessions varied. */
  maxPerTopic?: number;
}

/**
 * Pick questions for a session. Deterministic for a given seed and history.
 * Priority: one due mistake from an earlier day, then never-seen questions,
 * then ones not seen for a while. Topic variety is preserved where possible.
 */
export function selectQuestions(input: SelectionInput): string[] {
  const { bank, topics, attempts, today, count } = input;
  const maxReview = input.maxReview ?? 1;
  const maxPerTopic = input.maxPerTopic ?? 2;
  const seed = hashString(input.seed);

  const inTopics = topics.length > 0 ? bank.filter((q) => topics.includes(q.topic)) : [...bank];
  const pool = inTopics.length >= count ? inTopics : [...inTopics, ...bank.filter((q) => !inTopics.includes(q))];

  const history = questionHistory(attempts);
  const chosen: Question[] = [];
  const perTopic = new Map<string, number>();
  const take = (q: Question) => {
    chosen.push(q);
    perTopic.set(q.topic, (perTopic.get(q.topic) ?? 0) + 1);
  };

  // 1. Due mistakes: wrong last time, and not already seen today.
  const due = seededShuffle(
    pool.filter((q) => {
      const h = history.get(q.id);
      return h && !h.lastCorrect && diffDays(h.lastAnsweredOn, today) >= 1;
    }),
    seed ^ 0x9e3779b9,
  ).slice(0, maxReview);
  due.forEach(take);

  // 2. Everything else, freshest first.
  const freshness = (q: Question) => {
    const h = history.get(q.id);
    if (!h) return 0; //                                        never seen
    const age = diffDays(h.lastAnsweredOn, today);
    if (age >= 14) return 1;
    if (age >= 7) return 2;
    if (age >= 1) return 3;
    return 4; //                                                 seen today
  };
  // The user's topics always come before top-up questions from other topics.
  const preferred = new Set(inTopics.map((q) => q.id));
  const tier = (q: Question) => (preferred.has(q.id) ? 0 : 1);
  const rest = seededShuffle(
    pool.filter((q) => !chosen.includes(q)),
    seed,
  ).sort((a, b) => tier(a) - tier(b) || freshness(a) - freshness(b)); // stable sort keeps the shuffle within buckets

  for (const q of rest) {
    if (chosen.length >= count) break;
    if ((perTopic.get(q.topic) ?? 0) < maxPerTopic) take(q);
  }
  // Relax the topic cap if the pool is too narrow.
  for (const q of rest) {
    if (chosen.length >= count) break;
    if (!chosen.includes(q)) take(q);
  }
  return chosen.slice(0, count).map((q) => q.id);
}

// ---------------------------------------------------------------------------
// Attempts
// ---------------------------------------------------------------------------

export function dailyAttemptId(language: LanguageId, date: LocalDate): string {
  return `daily:${language}:${date}`;
}

export function createAttempt(params: {
  id: string;
  kind: ChallengeKind;
  language?: LanguageId;
  date: LocalDate;
  questionIds: string[];
  now: string;
  contentVersion: number;
}): ChallengeAttempt {
  return {
    id: params.id,
    kind: params.kind,
    date: params.date,
    language: params.language ?? "java",
    questionIds: params.questionIds,
    answers: [],
    startedAt: params.now,
    contentVersion: params.contentVersion,
  };
}

/**
 * Record an answer. Idempotent: a question can only be answered once per
 * attempt, so double-taps or replays can't change a score after the fact.
 */
export function answerQuestion(
  attempt: ChallengeAttempt,
  question: Pick<Question, "id" | "correctOptionId" | "options">,
  selectedOptionId: string,
  now: string,
): ChallengeAttempt {
  if (attempt.completedAt) return attempt;
  if (!attempt.questionIds.includes(question.id)) return attempt;
  if (attempt.answers.some((a) => a.questionId === question.id)) return attempt;
  if (!question.options.some((o) => o.id === selectedOptionId)) return attempt;

  const answer: Answer = {
    questionId: question.id,
    selectedOptionId,
    correct: selectedOptionId === question.correctOptionId,
    answeredAt: now,
  };
  const answers = [...attempt.answers, answer];
  const done = attempt.questionIds.every((id) => answers.some((a) => a.questionId === id));
  return { ...attempt, answers, ...(done ? { completedAt: now } : {}) };
}

export function attemptScore(attempt: ChallengeAttempt): { correct: number; total: number } {
  return {
    correct: attempt.answers.filter((a) => a.correct).length,
    total: attempt.questionIds.length,
  };
}

/** Index of the first unanswered question, or questionIds.length when done. */
export function currentQuestionIndex(attempt: ChallengeAttempt): number {
  const i = attempt.questionIds.findIndex((id) => !attempt.answers.some((a) => a.questionId === id));
  return i === -1 ? attempt.questionIds.length : i;
}

/** Stable per-attempt option order so answers aren't always in the same position. */
export function optionOrder<T extends { id: string }>(attemptId: string, questionId: string, options: readonly T[]): T[] {
  return seededShuffle(options, hashString(`${attemptId}|${questionId}`));
}

// ---------------------------------------------------------------------------
// Topic performance
// ---------------------------------------------------------------------------

export type TopicStanding = "new" | "learning" | "building" | "strong";

export interface TopicPerformance {
  topic: string;
  answered: number;
  correct: number;
  /** Distinct questions answered at least once. */
  questionsSeen: number;
  standing: TopicStanding;
}

/**
 * Evidence-based standing. "Strong" needs enough answers across several
 * distinct questions, so a lucky streak on one question doesn't count as mastery.
 */
export function topicPerformance(
  attempts: readonly ChallengeAttempt[],
  bank: readonly Question[],
): Map<string, TopicPerformance> {
  const topicOf = new Map(bank.map((q) => [q.id, q.topic]));
  const stats = new Map<string, { answered: number; correct: number; seen: Set<string>; recent: boolean[] }>();
  const ordered = [...attempts].sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1));
  for (const attempt of ordered) {
    for (const ans of attempt.answers) {
      const topic = topicOf.get(ans.questionId);
      if (!topic) continue;
      const s = stats.get(topic) ?? { answered: 0, correct: 0, seen: new Set<string>(), recent: [] };
      s.answered++;
      if (ans.correct) s.correct++;
      s.seen.add(ans.questionId);
      s.recent.push(ans.correct);
      stats.set(topic, s);
    }
  }

  const out = new Map<string, TopicPerformance>();
  for (const [topic, s] of stats) {
    const last = s.recent.slice(-6);
    const recentAccuracy = last.filter(Boolean).length / last.length;
    let standing: TopicStanding = "learning";
    if (s.answered >= 6 && s.seen.size >= 3 && recentAccuracy >= 0.8) standing = "strong";
    else if (s.answered >= 3 && recentAccuracy >= 0.5) standing = "building";
    out.set(topic, { topic, answered: s.answered, correct: s.correct, questionsSeen: s.seen.size, standing });
  }
  return out;
}
