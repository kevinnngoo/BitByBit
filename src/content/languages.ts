/** Languages BitByBit teaches. Each has its own topics, path and question bank. */
export const LANGUAGE_IDS = ["java", "python", "javascript", "sql"] as const;
export type LanguageId = (typeof LANGUAGE_IDS)[number];

export interface LanguageInfo {
  id: LanguageId;
  name: string;
  /** Prefix used in question ids, e.g. `py-` in `py-slice-step`. */
  questionPrefix: string;
  /** Prefix for topic ids. Java topics predate languages and have none. */
  topicPrefix: string;
  tagline: string;
  /** What the "checked by running it" promise means for this language. */
  verifiedOn: string;
}

export const LANGUAGES: Record<LanguageId, LanguageInfo> = {
  java: {
    id: "java",
    name: "Java",
    questionPrefix: "java-",
    topicPrefix: "",
    tagline: "CS courses, Android, and enterprise backends.",
    verifiedOn: "a real JDK",
  },
  python: {
    id: "python",
    name: "Python",
    questionPrefix: "py-",
    topicPrefix: "py-",
    tagline: "Scripting, data, and interview favorite.",
    verifiedOn: "CPython 3",
  },
  javascript: {
    id: "javascript",
    name: "JavaScript",
    questionPrefix: "js-",
    topicPrefix: "js-",
    tagline: "The language of the web, front to back.",
    verifiedOn: "Node.js",
  },
  sql: {
    id: "sql",
    name: "SQL",
    questionPrefix: "sql-",
    topicPrefix: "sql-",
    tagline: "Query data like every backend developer must.",
    verifiedOn: "PostgreSQL",
  },
};

export const LANGUAGE_LIST: LanguageInfo[] = LANGUAGE_IDS.map((id) => LANGUAGES[id]);

export function languageName(id: LanguageId): string {
  return LANGUAGES[id].name;
}
