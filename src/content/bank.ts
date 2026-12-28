import { JAVA_QUESTIONS } from "./java-questions";
import { JS_QUESTIONS } from "./js-questions";
import { JS_QUESTIONS_2 } from "./js-questions-2";
import { LANGUAGE_IDS, type LanguageId } from "./languages";
import { PYTHON_QUESTIONS } from "./python-questions";
import { PYTHON_QUESTIONS_2 } from "./python-questions-2";
import { questionSchema, type Question, type Topic } from "./schema";
import { SQL_QUESTIONS } from "./sql-questions";
import { SQL_QUESTIONS_2 } from "./sql-questions-2";
import { TOPICS_BY_LANGUAGE } from "./topics";

/** Validated question bank, every language. Throws at import time if any question is malformed. */
export const QUESTIONS: Question[] = [...JAVA_QUESTIONS, ...PYTHON_QUESTIONS, ...PYTHON_QUESTIONS_2, ...JS_QUESTIONS, ...JS_QUESTIONS_2, ...SQL_QUESTIONS, ...SQL_QUESTIONS_2].map((q) => {
  const parsed = questionSchema.safeParse(q);
  if (!parsed.success) {
    throw new Error(`Invalid question ${q.id}: ${parsed.error.message}`);
  }
  return parsed.data;
});

/**
 * Saved with every attempt, so results can be compared before and after a change to the curriculum.
 * 1: up to December 2026. 2: beginner Python, JavaScript and SQL, spaced review, difficulty that follows the learner.
 */
export const CONTENT_VERSION = 2;

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

export function getQuestion(id: string): Question | undefined {
  return QUESTION_BY_ID.get(id);
}

const BY_LANGUAGE = new Map<LanguageId, Question[]>(LANGUAGE_IDS.map((l) => [l, QUESTIONS.filter((q) => q.language === l)]));

export function questionsFor(language: LanguageId): Question[] {
  return BY_LANGUAGE.get(language) ?? [];
}

/** Topics that actually have questions, in curriculum order. */
export function availableTopics(language: LanguageId): Topic[] {
  const qs = questionsFor(language);
  return TOPICS_BY_LANGUAGE[language].filter((t) => qs.some((q) => q.topic === t.id)).sort((a, b) => a.order - b.order);
}

/** Java topics with questions (kept for existing callers). */
export const AVAILABLE_TOPICS = availableTopics("java");
