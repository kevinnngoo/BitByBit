import type { LanguageId } from "./languages";

/**
 * One study plan per curriculum group: a short description of what the plan
 * covers. The topics, order and progress come from the curriculum and the
 * learner's answers, so only the words live here.
 */
export const STUDY_PLAN_DESCRIPTIONS: Readonly<Record<LanguageId, Readonly<Record<string, string>>>> = {
  java: {
    Fundamentals: "Variables to arrays. The base every later topic leans on.",
    "Object-oriented": "Classes, constructors, inheritance, interfaces and polymorphism.",
    "Core library": "Collections, generics, HashMaps, exceptions and enums.",
    Engineering: "Time complexity, picking data structures and debugging.",
  },
  python: {
    Fundamentals: "Types, strings, truthiness, loops and functions.",
    "Data structures": "Lists, slicing, dicts, sets and comprehensions.",
    "Going further": "Classes and exceptions.",
  },
  javascript: {
    Fundamentals: "Types, equality and coercion, template strings, functions and scope.",
    "Data & objects": "Arrays, objects, closures and `this`.",
    "Going further": "Promises, async code and errors.",
  },
  sql: {
    Querying: "Filtering rows, handling NULL, sorting and limiting results.",
    Summarizing: "Aggregates, GROUP BY and HAVING.",
    "Combining tables": "Joins and subqueries.",
    "Changing data": "INSERT, UPDATE and DELETE.",
  },
};
