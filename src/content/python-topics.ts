import type { Topic } from "./schema";

/** Python curriculum, in suggested learning order. */
export const PYTHON_TOPICS: Topic[] = [
  { id: "py-basics", name: "Variables & types", order: 1, group: "Fundamentals", language: "python" },
  { id: "py-strings", name: "Strings", order: 2, group: "Fundamentals", language: "python" },
  { id: "py-conditionals", name: "Conditionals & truthiness", order: 3, group: "Fundamentals", language: "python" },
  { id: "py-loops", name: "Loops & range", order: 4, group: "Fundamentals", language: "python" },
  { id: "py-functions", name: "Functions", order: 5, group: "Fundamentals", language: "python" },
  { id: "py-lists", name: "Lists & slicing", order: 6, group: "Data structures", language: "python" },
  { id: "py-dicts", name: "Dicts & sets", order: 7, group: "Data structures", language: "python" },
  { id: "py-comprehensions", name: "Comprehensions", order: 8, group: "Data structures", language: "python" },
  { id: "py-classes", name: "Classes", order: 9, group: "Going further", language: "python" },
  { id: "py-exceptions", name: "Exceptions", order: 10, group: "Going further", language: "python" },
];
