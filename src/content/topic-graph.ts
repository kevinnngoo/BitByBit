import type { LanguageId } from "./languages";

type Prerequisites = Readonly<Record<string, readonly string[]>>;

/**
 * Prerequisite edges for the skill map, per language. Each topic lists the
 * topics that should feel comfortable first. Edges always point to an earlier
 * topic in curriculum order (checked in tests), so the map reads left to right
 * and has no cycles.
 */
export const PREREQUISITES: Readonly<Record<LanguageId, Prerequisites>> = {
  java: {
    variables: [],
    operators: ["variables"],
    strings: ["variables"],
    input: ["strings"],
    conditionals: ["operators"],
    logical: ["conditionals"],
    loops: ["conditionals"],
    methods: ["loops"],
    arrays: ["loops"],
    classes: ["methods"],
    constructors: ["classes"],
    encapsulation: ["constructors"],
    inheritance: ["classes"],
    interfaces: ["inheritance"],
    polymorphism: ["interfaces"],
    collections: ["arrays", "classes"],
    exceptions: ["methods"],
    generics: ["collections"],
    hashmaps: ["collections"],
    enums: ["classes"],
    complexity: ["loops", "arrays"],
    "data-structures": ["hashmaps", "complexity"],
    debugging: ["exceptions"],
  },
  python: {
    "py-basics": [],
    "py-strings": ["py-basics"],
    "py-conditionals": ["py-basics"],
    "py-loops": ["py-conditionals"],
    "py-functions": ["py-loops"],
    "py-lists": ["py-loops"],
    "py-dicts": ["py-lists"],
    "py-comprehensions": ["py-lists", "py-dicts"],
    "py-classes": ["py-functions"],
    "py-exceptions": ["py-functions"],
  },
  javascript: {
    "js-basics": [],
    "js-equality": ["js-basics"],
    "js-control": ["js-equality"],
    "js-strings": ["js-basics"],
    "js-functions": ["js-control"],
    "js-arrays": ["js-functions"],
    "js-objects": ["js-functions"],
    "js-closures": ["js-functions", "js-objects"],
    "js-async": ["js-closures"],
    "js-errors": ["js-functions"],
  },
  sql: {
    "sql-select": [],
    "sql-null": ["sql-select"],
    "sql-sorting": ["sql-select"],
    "sql-aggregates": ["sql-null"],
    "sql-grouping": ["sql-aggregates"],
    "sql-joins": ["sql-select"],
    "sql-subqueries": ["sql-aggregates", "sql-joins"],
    "sql-modifying": ["sql-select"],
  },
};
