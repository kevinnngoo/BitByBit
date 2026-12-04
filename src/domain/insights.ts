import type { LanguageId } from "@/content/languages";
import type { Question } from "@/content/schema";
import type { ChallengeAttempt } from "./types";

export interface LanguageInsight {
  language: LanguageId;
  answered: number;
  correct: number;
  /** 0..1, or null with no answers. */
  accuracy: number | null;
}

export interface TopicInsight {
  topic: string;
  language: LanguageId;
  answered: number;
  accuracy: number;
}

/** Minimum answers before a topic can be called "weak": a single miss isn't a pattern. */
export const WEAK_TOPIC_MIN_ANSWERS = 3;

/** Accuracy per language and the weakest topics, derived from every answer ever given. */
export function insights(attempts: readonly ChallengeAttempt[], bank: readonly Question[]): { languages: LanguageInsight[]; weakest: TopicInsight[] } {
  const byId = new Map(bank.map((q) => [q.id, q]));
  const langs = new Map<LanguageId, { answered: number; correct: number }>();
  const topics = new Map<string, { language: LanguageId; answered: number; correct: number }>();
  for (const a of attempts) {
    for (const ans of a.answers) {
      const q = byId.get(ans.questionId);
      if (!q) continue;
      const l = langs.get(q.language) ?? { answered: 0, correct: 0 };
      l.answered++;
      if (ans.correct) l.correct++;
      langs.set(q.language, l);
      const t = topics.get(q.topic) ?? { language: q.language, answered: 0, correct: 0 };
      t.answered++;
      if (ans.correct) t.correct++;
      topics.set(q.topic, t);
    }
  }
  const languages = [...langs.entries()]
    .map(([language, s]) => ({ language, answered: s.answered, correct: s.correct, accuracy: s.answered ? s.correct / s.answered : null }))
    .sort((a, b) => b.answered - a.answered);
  const weakest = [...topics.entries()]
    .filter(([, s]) => s.answered >= WEAK_TOPIC_MIN_ANSWERS && s.correct < s.answered)
    .map(([topic, s]) => ({ topic, language: s.language, answered: s.answered, accuracy: s.correct / s.answered }))
    .sort((a, b) => a.accuracy - b.accuracy || b.answered - a.answered)
    .slice(0, 3);
  return { languages, weakest };
}
