import type { LanguageId } from "./languages";
import type { Topic } from "./schema";
import { JAVA_TOPICS } from "./java-topics";
import { JS_TOPICS } from "./js-topics";
import { PYTHON_TOPICS } from "./python-topics";
import { SQL_TOPICS } from "./sql-topics";

export const TOPICS_BY_LANGUAGE: Record<LanguageId, Topic[]> = {
  java: JAVA_TOPICS,
  python: PYTHON_TOPICS,
  javascript: JS_TOPICS,
  sql: SQL_TOPICS,
};

export const ALL_TOPICS: Topic[] = Object.values(TOPICS_BY_LANGUAGE).flat();

export const TOPIC_BY_ID = new Map(ALL_TOPICS.map((t) => [t.id, t]));

export function topicName(id: string): string {
  return TOPIC_BY_ID.get(id)?.name ?? id;
}
