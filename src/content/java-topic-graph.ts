/**
 * Prerequisite edges for the Java skill map. Each topic lists the topics that
 * should feel comfortable first. Edges always point to an earlier topic in
 * curriculum order (checked in tests), so the map reads left to right.
 */
export const JAVA_PREREQUISITES: Readonly<Record<string, readonly string[]>> = {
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
};
