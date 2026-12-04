import type { Topic } from "./schema";

/** Java curriculum, in suggested learning order. */
export const JAVA_TOPICS: Topic[] = [
  { id: "variables", name: "Variables & data types", order: 1, group: "Fundamentals", language: "java" },
  { id: "operators", name: "Arithmetic operators", order: 2, group: "Fundamentals", language: "java" },
  { id: "strings", name: "Strings", order: 3, group: "Fundamentals", language: "java" },
  { id: "input", name: "User input", order: 4, group: "Fundamentals", language: "java" },
  { id: "conditionals", name: "Conditionals", order: 5, group: "Fundamentals", language: "java" },
  { id: "logical", name: "Logical operators", order: 6, group: "Fundamentals", language: "java" },
  { id: "loops", name: "Loops", order: 7, group: "Fundamentals", language: "java" },
  { id: "methods", name: "Methods", order: 8, group: "Fundamentals", language: "java" },
  { id: "arrays", name: "Arrays", order: 9, group: "Fundamentals", language: "java" },
  { id: "classes", name: "Classes & objects", order: 10, group: "Object-oriented", language: "java" },
  { id: "constructors", name: "Constructors", order: 11, group: "Object-oriented", language: "java" },
  { id: "encapsulation", name: "Encapsulation", order: 12, group: "Object-oriented", language: "java" },
  { id: "inheritance", name: "Inheritance", order: 13, group: "Object-oriented", language: "java" },
  { id: "interfaces", name: "Interfaces", order: 14, group: "Object-oriented", language: "java" },
  { id: "polymorphism", name: "Polymorphism", order: 15, group: "Object-oriented", language: "java" },
  { id: "collections", name: "Collections", order: 16, group: "Core library", language: "java" },
  { id: "exceptions", name: "Exception handling", order: 17, group: "Core library", language: "java" },
  { id: "generics", name: "Generics", order: 18, group: "Core library", language: "java" },
  { id: "hashmaps", name: "HashMaps", order: 19, group: "Core library", language: "java" },
  { id: "enums", name: "Enums", order: 20, group: "Core library", language: "java" },
  { id: "complexity", name: "Time complexity", order: 21, group: "Engineering", language: "java" },
  { id: "data-structures", name: "Choosing data structures", order: 22, group: "Engineering", language: "java" },
  { id: "debugging", name: "Debugging", order: 23, group: "Engineering", language: "java" },
];

