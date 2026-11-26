import type { Topic } from "./schema";

/** Java curriculum, in suggested learning order. */
export const JAVA_TOPICS: Topic[] = [
  { id: "variables", name: "Variables & data types", order: 1, group: "Fundamentals" },
  { id: "operators", name: "Arithmetic operators", order: 2, group: "Fundamentals" },
  { id: "strings", name: "Strings", order: 3, group: "Fundamentals" },
  { id: "input", name: "User input", order: 4, group: "Fundamentals" },
  { id: "conditionals", name: "Conditionals", order: 5, group: "Fundamentals" },
  { id: "logical", name: "Logical operators", order: 6, group: "Fundamentals" },
  { id: "loops", name: "Loops", order: 7, group: "Fundamentals" },
  { id: "methods", name: "Methods", order: 8, group: "Fundamentals" },
  { id: "arrays", name: "Arrays", order: 9, group: "Fundamentals" },
  { id: "classes", name: "Classes & objects", order: 10, group: "Object-oriented" },
  { id: "constructors", name: "Constructors", order: 11, group: "Object-oriented" },
  { id: "encapsulation", name: "Encapsulation", order: 12, group: "Object-oriented" },
  { id: "inheritance", name: "Inheritance", order: 13, group: "Object-oriented" },
  { id: "interfaces", name: "Interfaces", order: 14, group: "Object-oriented" },
  { id: "polymorphism", name: "Polymorphism", order: 15, group: "Object-oriented" },
  { id: "collections", name: "Collections", order: 16, group: "Core library" },
  { id: "exceptions", name: "Exception handling", order: 17, group: "Core library" },
  { id: "generics", name: "Generics", order: 18, group: "Core library" },
  { id: "hashmaps", name: "HashMaps", order: 19, group: "Core library" },
  { id: "enums", name: "Enums", order: 20, group: "Core library" },
  { id: "complexity", name: "Time complexity", order: 21, group: "Engineering" },
  { id: "data-structures", name: "Choosing data structures", order: 22, group: "Engineering" },
  { id: "debugging", name: "Debugging", order: 23, group: "Engineering" },
];

export const TOPIC_BY_ID = new Map(JAVA_TOPICS.map((t) => [t.id, t]));

export function topicName(id: string): string {
  return TOPIC_BY_ID.get(id)?.name ?? id;
}
