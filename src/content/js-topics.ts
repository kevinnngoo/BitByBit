import type { Topic } from "./schema";

/** JavaScript curriculum, in suggested learning order. */
export const JS_TOPICS: Topic[] = [
  { id: "js-basics", name: "Variables & types", order: 1, group: "Fundamentals", language: "javascript" },
  { id: "js-equality", name: "Equality & coercion", order: 2, group: "Fundamentals", language: "javascript" },
  { id: "js-strings", name: "Strings & templates", order: 3, group: "Fundamentals", language: "javascript" },
  { id: "js-functions", name: "Functions & scope", order: 4, group: "Fundamentals", language: "javascript" },
  { id: "js-arrays", name: "Arrays", order: 5, group: "Data & objects", language: "javascript" },
  { id: "js-objects", name: "Objects", order: 6, group: "Data & objects", language: "javascript" },
  { id: "js-closures", name: "Closures & this", order: 7, group: "Data & objects", language: "javascript" },
  { id: "js-async", name: "Promises & async", order: 8, group: "Going further", language: "javascript" },
  { id: "js-errors", name: "Errors", order: 9, group: "Going further", language: "javascript" },
];
