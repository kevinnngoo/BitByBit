import type { Question } from "@/content/schema";
import type { LocalDate } from "@/lib/dates";
import { hashString, questionHistory, seededShuffle } from "./challenge";
import { dueReviews } from "./review";
import type { ChallengeAttempt } from "./types";

/**
 * Which questions go into a session. See docs/decisions/0004-question-selection.md for the reasoning.
 */

type Difficulty = Question["difficulty"];

/** Right answers needed (on different questions) before the next difficulty opens in a topic. */
const EASY_TO_PASS = 2;
const MEDIUM_TO_PASS = 3;

/** The hardest difficulty a person is ready for in each topic, judged by their latest answers. */
export function unlockedDifficulty(bank: readonly Question[], attempts: readonly ChallengeAttempt[]): Map<string, Difficulty> {
  const history = questionHistory(attempts);
  const counts = new Map<string, { total: Record<Difficulty, number>; right: Record<Difficulty, number> }>();
  for (const q of bank) {
    const c = counts.get(q.topic) ?? { total: { 1: 0, 2: 0, 3: 0 }, right: { 1: 0, 2: 0, 3: 0 } };
    c.total[q.difficulty]++;
    if (history.get(q.id)?.lastCorrect) c.right[q.difficulty]++;
    counts.set(q.topic, c);
  }
  return new Map(
    [...counts].map(([topic, { total, right }]) => {
      // A topic with only one easy question asks for one, not two.
      if (right[1] < Math.min(EASY_TO_PASS, total[1])) return [topic, 1];
      if (right[2] < Math.min(MEDIUM_TO_PASS, total[2])) return [topic, 2];
      return [topic, 3];
    }),
  );
}

export interface SelectionInput {
  bank: readonly Question[];
  /** Every topic id in this language, in curriculum order. */
  topicOrder: readonly string[];
  prerequisites: Readonly<Record<string, readonly string[]>>;
  /** Topic ids the person is studying. Empty means all of them mixed ("I know the basics"). */
  topics: readonly string[];
  attempts: readonly ChallengeAttempt[];
  today: LocalDate;
  seed: string;
  count: number;
  /** Include at most this many reviews that are due, unless there's nothing new left. */
  maxReview?: number;
  /** Max questions from a single topic, to keep sessions varied. */
  maxPerTopic?: number;
  /** For practice on chosen topics: repeat questions rather than move on to other topics. */
  stayOnTopics?: boolean;
}

/**
 * Picks questions for a session. The same history and seed always give the same questions.
 *
 * 1. Up to `maxReview` due reviews.
 * 2. New questions in the person's topics, at a difficulty they're ready for.
 * 3. New questions in the next topics, one topic at a time.
 * 4. Only when those run out: more due reviews, then harder questions, then the ones seen longest ago.
 */
export function selectQuestions(input: SelectionInput): string[] {
  const { bank, topicOrder, prerequisites, attempts, today, count } = input;
  const maxReview = input.maxReview ?? 2;
  const maxPerTopic = input.maxPerTopic ?? 2;

  const mixed = input.topics.length === 0;
  const mine = new Set(mixed ? topicOrder : input.topics);
  const history = questionHistory(attempts);
  const unlocked = unlockedDifficulty(bank, attempts);
  const order = new Map(topicOrder.map((t, i) => [t, i]));
  const rank = (topic: string) => order.get(topic) ?? topicOrder.length;

  const isReady = (q: Question) => q.difficulty <= Math.max(mixed ? 2 : 1, unlocked.get(q.topic) ?? 1);

  // A topic waits until the topics it builds on have started to go well. Topics the person left out don't hold it up.
  const rightIn = new Map<string, number>();
  for (const q of bank) if (history.get(q.id)?.lastCorrect) rightIn.set(q.topic, (rightIn.get(q.topic) ?? 0) + 1);
  const isOpen = (topic: string) => mixed || (prerequisites[topic] ?? []).every((p) => !mine.has(p) || (rightIn.get(p) ?? 0) >= EASY_TO_PASS);
  const waiting = (q: Question) => (isOpen(q.topic) ? -1 : rank(q.topic));

  // After their own topics, people move on to what follows, then to anything they skipped.
  const lastMine = Math.max(-1, ...[...mine].map(rank));
  const distance = (q: Question) => (rank(q.topic) > lastMine ? rank(q.topic) : rank(q.topic) + topicOrder.length + 1);

  const byId = new Map(bank.map((q) => [q.id, q]));
  const due = dueReviews(attempts, today).flatMap((id) => byId.get(id) ?? []);
  // Everything below starts shuffled. Sorting is stable, so ties stay in shuffled order.
  const pool = seededShuffle(bank, hashString(input.seed));
  const unseen = pool.filter((q) => !history.has(q.id));
  const lastSeen = (q: Question) => history.get(q.id)?.lastAnsweredOn ?? "";
  const seen = pool.filter((q) => history.has(q.id)).sort((a, b) => lastSeen(a).localeCompare(lastSeen(b)));

  const isMine = (q: Question) => mine.has(q.topic);
  const isOther = (q: Question) => !mine.has(q.topic);

  const newMine = unseen.filter((q) => isMine(q) && isReady(q)).sort((a, b) => waiting(a) - waiting(b));
  const newNext = unseen.filter((q) => isOther(q) && isReady(q)).sort((a, b) => distance(a) - distance(b));
  const harder = unseen.filter((q) => !isReady(q)).sort((a, b) => a.difficulty - b.difficulty);

  const chosen: Question[] = [];
  const take = (from: readonly Question[], limit = count, perTopic = Infinity) => {
    for (const q of from) {
      if (chosen.length >= Math.min(count, limit)) return;
      if (chosen.includes(q) || chosen.filter((c) => c.topic === q.topic).length >= perTopic) continue;
      chosen.push(q);
    }
  };

  take(input.stayOnTopics ? due.filter(isMine) : due, maxReview);
  take(newMine, count, maxPerTopic);
  take(newMine);
  if (input.stayOnTopics) {
    for (const group of [due, harder, seen]) take(group.filter(isMine));
  }
  for (const group of [newNext, due, harder, seen]) take(group);
  return chosen.map((q) => q.id);
}
