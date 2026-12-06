import { questionsFor } from "@/content/bank";
import type { LanguageId } from "@/content/languages";
import type { Topic } from "@/content/schema";
import { PREREQUISITES } from "@/content/topic-graph";
import { TOPICS_BY_LANGUAGE } from "@/content/topics";
import { topicPerformance, type TopicPerformance, type TopicStanding } from "./challenge";
import type { ChallengeAttempt } from "./types";

export interface SkillNode {
  id: string;
  name: string;
  group: Topic["group"];
  order: number;
  /** Column (topic group) and row within it, for the desktop map. */
  column: number;
  row: number;
  standing: TopicStanding;
  answered: number;
  correct: number;
  questionsSeen: number;
  /** Questions in the bank for this topic. */
  questionCount: number;
  prerequisites: string[];
  /** Topics that list this one as a prerequisite. */
  unlocks: string[];
}

export interface SkillMap {
  groups: Topic["group"][];
  nodes: SkillNode[];
  edges: { from: string; to: string }[];
  /** A sensible next topic to practise, or null when everything is strong. */
  suggestedId: string | null;
}

/**
 * Builds the skill map from the curriculum, its prerequisite edges and the
 * person's topic performance. Pure: the same inputs always give the same map.
 */
export function buildSkillMap(
  topics: readonly Topic[],
  prerequisites: Readonly<Record<string, readonly string[]>>,
  performance: ReadonlyMap<string, TopicPerformance>,
  questionCounts: ReadonlyMap<string, number>,
): SkillMap {
  const ordered = [...topics].sort((a, b) => a.order - b.order);
  const known = new Set(ordered.map((t) => t.id));
  const groups: Topic["group"][] = [];
  const rowsUsed = new Map<string, number>();
  const nodes: SkillNode[] = [];
  const edges: { from: string; to: string }[] = [];

  for (const t of ordered) {
    if (!groups.includes(t.group)) groups.push(t.group);
    const row = rowsUsed.get(t.group) ?? 0;
    rowsUsed.set(t.group, row + 1);
    const perf = performance.get(t.id);
    const prereqs = (prerequisites[t.id] ?? []).filter((p) => known.has(p));
    for (const p of prereqs) edges.push({ from: p, to: t.id });
    nodes.push({
      id: t.id,
      name: t.name,
      group: t.group,
      order: t.order,
      column: groups.indexOf(t.group),
      row,
      standing: perf?.standing ?? "new",
      answered: perf?.answered ?? 0,
      correct: perf?.correct ?? 0,
      questionsSeen: perf?.questionsSeen ?? 0,
      questionCount: questionCounts.get(t.id) ?? 0,
      prerequisites: prereqs,
      unlocks: [],
    });
  }

  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const e of edges) byId.get(e.from)?.unlocks.push(e.to);

  // Next: the earliest topic that has questions, isn't strong yet, and whose
  // prerequisites have all been started. Topics in progress come before new ones.
  const ready = nodes.filter(
    (n) => n.questionCount > 0 && n.standing !== "strong" && n.prerequisites.every((p) => byId.get(p)!.standing !== "new"),
  );
  const suggested = ready.find((n) => n.standing !== "new") ?? ready[0] ?? null;

  return { groups, nodes, edges, suggestedId: suggested?.id ?? null };
}

/**
 * The skill map for one language from answer history. Every screen that shows
 * topic progress (map, Practice path, lesson summary, language picker) reads
 * this, so they all agree on standings and on what to do next.
 */
export function skillMapFor(language: LanguageId, attempts: readonly ChallengeAttempt[]): SkillMap {
  const bank = questionsFor(language);
  const counts = new Map<string, number>();
  for (const q of bank) counts.set(q.topic, (counts.get(q.topic) ?? 0) + 1);
  return buildSkillMap(TOPICS_BY_LANGUAGE[language], PREREQUISITES[language], topicPerformance(attempts, bank), counts);
}
