import type { Question } from "@/content/schema";
import { hashString, questionHistory, seededShuffle } from "./challenge";
import type { SkillMap, SkillNode } from "./skill-map";
import type { ChallengeAttempt } from "./types";

/**
 * The learning path: the skill map read as units (topic groups) of skills in
 * curriculum order. It uses the map's standings and the map's suggestion, so
 * the Practice path and the skill map never disagree about progress.
 * Nothing is ever locked: the path suggests an order, it doesn't stop people
 * who already know a topic from jumping ahead.
 */

export const LESSON_QUESTION_COUNT = 5;

export interface PathSkill extends SkillNode {
  /** The suggested next skill (the map's suggestion). */
  current: boolean;
}

export interface PathUnit {
  index: number;
  group: string;
  skills: PathSkill[];
  strong: number;
}

export interface LearningPath {
  units: PathUnit[];
  current: PathSkill | null;
  strongSkills: number;
  totalSkills: number;
}

export function learningPath(map: SkillMap): LearningPath {
  const skills: PathSkill[] = map.nodes
    .filter((n) => n.questionCount > 0)
    .sort((a, b) => a.order - b.order)
    .map((n) => ({ ...n, current: n.id === map.suggestedId }));

  const units: PathUnit[] = [];
  for (const skill of skills) {
    let unit = units.at(-1);
    if (!unit || unit.group !== skill.group) {
      unit = { index: units.length + 1, group: skill.group, skills: [], strong: 0 };
      units.push(unit);
    }
    unit.skills.push(skill);
    if (skill.standing === "strong") unit.strong++;
  }

  return {
    units,
    current: skills.find((s) => s.current) ?? null,
    strongSkills: skills.filter((s) => s.standing === "strong").length,
    totalSkills: skills.length,
  };
}

/**
 * Questions for one lesson on one topic. Deterministic for a seed.
 * Order of priority: never seen (easiest first), then last answered wrong, then the
 * ones answered correctly longest ago. Never pads with other topics, so a lesson
 * on a small topic is simply shorter.
 */
export function lessonQuestions(input: {
  bank: readonly Question[];
  topic: string;
  attempts: readonly ChallengeAttempt[];
  seed: string;
  count?: number;
}): string[] {
  const count = input.count ?? LESSON_QUESTION_COUNT;
  const history = questionHistory(input.attempts);
  const pool = input.bank.filter((q) => q.topic === input.topic);
  const bucket = (q: Question) => {
    const h = history.get(q.id);
    if (!h) return 0;
    return h.lastCorrect ? 2 : 1;
  };
  const age = (q: Question) => history.get(q.id)?.lastAnsweredOn ?? "";
  return seededShuffle(pool, hashString(input.seed))
    .sort((a, b) => bucket(a) - bucket(b) || (bucket(a) === 0 ? a.difficulty - b.difficulty : bucket(a) === 2 ? age(a).localeCompare(age(b)) : 0))
    .slice(0, count)
    .map((q) => q.id);
}

/** Lesson attempts are practice attempts with a recognizable id, so no schema change is needed. */
export function lessonAttemptPrefix(topic: string): string {
  return `practice:lesson:${topic}:`;
}

export function lessonTopicOf(attemptId: string): string | null {
  const m = /^practice:lesson:([a-z0-9-]+):/.exec(attemptId);
  return m ? m[1] : null;
}
