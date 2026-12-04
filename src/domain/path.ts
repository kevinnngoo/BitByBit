import type { Question, Topic } from "@/content/schema";
import { hashString, questionHistory, seededShuffle } from "./challenge";
import type { ChallengeAttempt } from "./types";

/**
 * The learning path: the curriculum laid out as units (topic groups) of
 * skills (topics). Everything here is derived from answer history, never
 * stored, so it can't drift and needs no migration when the bank grows.
 *
 * A skill is "mastered" when the latest answer to every one of its questions
 * is correct. Adding questions to a topic later honestly moves it back to
 * "in progress". Nothing is ever locked: the path suggests an order, it
 * doesn't stop people who already know a topic from jumping ahead.
 */

export const LESSON_QUESTION_COUNT = 5;

export type SkillStatus = "new" | "started" | "mastered";

export interface PathSkill {
  topic: Topic;
  total: number;
  /** Distinct questions answered at least once. */
  seen: number;
  /** Distinct questions whose latest answer was correct. */
  mastered: number;
  status: SkillStatus;
  /** The suggested next skill: the first one in curriculum order that isn't mastered. */
  current: boolean;
}

export interface PathUnit {
  index: number;
  group: string;
  skills: PathSkill[];
  mastered: number;
}

export interface LearningPath {
  units: PathUnit[];
  current: PathSkill | null;
  masteredSkills: number;
  totalSkills: number;
}

export function learningPath(
  topics: readonly Topic[],
  bank: readonly Question[],
  attempts: readonly ChallengeAttempt[],
): LearningPath {
  const history = questionHistory(attempts);
  const ordered = [...topics].sort((a, b) => a.order - b.order);
  const skills: PathSkill[] = [];
  for (const topic of ordered) {
    const questions = bank.filter((q) => q.topic === topic.id);
    if (questions.length === 0) continue;
    let seen = 0;
    let mastered = 0;
    for (const q of questions) {
      const h = history.get(q.id);
      if (!h) continue;
      seen++;
      if (h.lastCorrect) mastered++;
    }
    const status: SkillStatus = mastered === questions.length ? "mastered" : seen > 0 ? "started" : "new";
    skills.push({ topic, total: questions.length, seen, mastered, status, current: false });
  }

  const current = skills.find((s) => s.status !== "mastered") ?? null;
  if (current) current.current = true;

  const units: PathUnit[] = [];
  for (const skill of skills) {
    let unit = units.at(-1);
    if (!unit || unit.group !== skill.topic.group) {
      unit = { index: units.length + 1, group: skill.topic.group, skills: [], mastered: 0 };
      units.push(unit);
    }
    unit.skills.push(skill);
    if (skill.status === "mastered") unit.mastered++;
  }

  return {
    units,
    current,
    masteredSkills: skills.filter((s) => s.status === "mastered").length,
    totalSkills: skills.length,
  };
}

/**
 * Questions for one lesson on one topic. Deterministic for a seed.
 * Order of priority: never seen, then last answered wrong, then the ones
 * answered correctly longest ago. Never pads with other topics, so a lesson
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
    .sort((a, b) => bucket(a) - bucket(b) || (bucket(a) === 2 ? age(a).localeCompare(age(b)) : 0))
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
