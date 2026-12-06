import type { Question, QuestionType } from "@/content/schema";
import { questionHistory } from "./challenge";
import type { SkillMap, SkillNode } from "./skill-map";
import type { ChallengeAttempt } from "./types";

/**
 * The library: study plans (one per curriculum group) and the full question
 * list with filters. Pure and derived from the skill map and answer history.
 */

export type PlanStatus = "not-started" | "in-progress" | "complete";

export interface StudyPlan {
  group: string;
  description: string;
  topics: SkillNode[];
  questionCount: number;
  strong: number;
  status: PlanStatus;
  /** The plan's next topic: the first one in order that isn't strong yet. */
  next: SkillNode | null;
}

export function studyPlans(map: SkillMap, descriptions: Readonly<Record<string, string>>): StudyPlan[] {
  return map.groups.map((group) => {
    const topics = map.nodes.filter((n) => n.group === group && n.questionCount > 0).sort((a, b) => a.order - b.order);
    const strong = topics.filter((t) => t.standing === "strong").length;
    const started = topics.some((t) => t.standing !== "new");
    return {
      group,
      description: descriptions[group] ?? "",
      topics,
      questionCount: topics.reduce((sum, t) => sum + t.questionCount, 0),
      strong,
      status: strong === topics.length ? "complete" : started ? "in-progress" : "not-started",
      next: topics.find((t) => t.standing !== "strong") ?? null,
    };
  });
}

export type QuestionStatus = "new" | "correct" | "missed";

export interface QuestionRow {
  question: Question;
  /** From the latest answer: correct, missed, or not tried yet. */
  status: QuestionStatus;
}

export function questionRows(bank: readonly Question[], attempts: readonly ChallengeAttempt[]): QuestionRow[] {
  const history = questionHistory(attempts);
  return bank.map((question) => {
    const h = history.get(question.id);
    return { question, status: !h ? "new" : h.lastCorrect ? "correct" : "missed" };
  });
}

export interface QuestionFilter {
  query: string;
  /** Empty means every topic. */
  topics: readonly string[];
  /** Empty means every difficulty. */
  difficulties: readonly Question["difficulty"][];
  type: QuestionType | null;
  status: QuestionStatus | null;
}

export const NO_FILTER: QuestionFilter = { query: "", topics: [], difficulties: [], type: null, status: null };

/** Case-insensitive search over the prompt, takeaway, topic name, tags and code; every word must match. */
export function filterQuestions(rows: readonly QuestionRow[], filter: QuestionFilter, topicName: (id: string) => string): QuestionRow[] {
  const words = filter.query.toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(({ question: q, status }) => {
    if (filter.topics.length > 0 && !filter.topics.includes(q.topic)) return false;
    if (filter.difficulties.length > 0 && !filter.difficulties.includes(q.difficulty)) return false;
    if (filter.type && q.type !== filter.type) return false;
    if (filter.status && status !== filter.status) return false;
    if (words.length === 0) return true;
    const haystack = [q.prompt, q.objective, topicName(q.topic), ...q.tags, q.code ?? ""].join(" ").toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

/**
 * Up to `count` questions to practise from a filtered list: missed first,
 * then never tried, then ones answered correctly. Keeps list order within each group.
 */
export function pickFromList(rows: readonly QuestionRow[], count: number): string[] {
  const rank: Record<QuestionStatus, number> = { missed: 0, new: 1, correct: 2 };
  return rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => rank[a.r.status] - rank[b.r.status] || a.i - b.i)
    .slice(0, count)
    .map(({ r }) => r.question.id);
}
