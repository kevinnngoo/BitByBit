import { JAVA_BANK_VERSION, JAVA_QUESTIONS } from "./java-questions";
import { questionSchema, type Question } from "./schema";
import { JAVA_TOPICS } from "./java-topics";

/** Validated question bank. Throws at import time if any question is malformed. */
export const QUESTIONS: Question[] = JAVA_QUESTIONS.map((q) => {
  const parsed = questionSchema.safeParse(q);
  if (!parsed.success) {
    throw new Error(`Invalid question ${q.id}: ${parsed.error.message}`);
  }
  return parsed.data;
});

export const CONTENT_VERSION = JAVA_BANK_VERSION;

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

export function getQuestion(id: string): Question | undefined {
  return QUESTION_BY_ID.get(id);
}

/** Topics that actually have questions, in curriculum order. */
export const AVAILABLE_TOPICS = JAVA_TOPICS.filter((t) => QUESTIONS.some((q) => q.topic === t.id));
