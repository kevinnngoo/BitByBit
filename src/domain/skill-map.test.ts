import { describe, expect, it } from "vitest";
import { JAVA_PREREQUISITES } from "@/content/java-topic-graph";
import { JAVA_TOPICS } from "@/content/java-topics";
import type { Topic } from "@/content/schema";
import type { TopicPerformance, TopicStanding } from "./challenge";
import { buildSkillMap } from "./skill-map";

const topics: Topic[] = [
  { id: "a", name: "A", order: 1, group: "Fundamentals", language: "java" },
  { id: "b", name: "B", order: 2, group: "Fundamentals", language: "java" },
  { id: "c", name: "C", order: 3, group: "Object-oriented", language: "java" },
  { id: "d", name: "D", order: 4, group: "Object-oriented", language: "java" },
];
const prereqs = { a: [], b: ["a"], c: ["b", "missing"], d: ["c"] };
const counts = new Map([["a", 3], ["b", 3], ["c", 3], ["d", 0]]);

function perf(entries: [string, TopicStanding][]): Map<string, TopicPerformance> {
  return new Map(entries.map(([topic, standing]) => [topic, { topic, standing, answered: 6, correct: 5, questionsSeen: 3 }]));
}

describe("buildSkillMap", () => {
  it("lays topics out in group columns and curriculum rows", () => {
    const map = buildSkillMap(topics, prereqs, new Map(), counts);
    expect(map.groups).toEqual(["Fundamentals", "Object-oriented"]);
    expect(map.nodes.map((n) => [n.id, n.column, n.row])).toEqual([
      ["a", 0, 0],
      ["b", 0, 1],
      ["c", 1, 0],
      ["d", 1, 1],
    ]);
  });

  it("drops edges to unknown topics and records what each topic unlocks", () => {
    const map = buildSkillMap(topics, prereqs, new Map(), counts);
    expect(map.edges).toEqual([
      { from: "a", to: "b" },
      { from: "b", to: "c" },
      { from: "c", to: "d" },
    ]);
    expect(map.nodes.find((n) => n.id === "b")!.unlocks).toEqual(["c"]);
  });

  it("treats topics without answers as new", () => {
    const map = buildSkillMap(topics, prereqs, perf([["a", "building"]]), counts);
    expect(map.nodes.map((n) => n.standing)).toEqual(["building", "new", "new", "new"]);
  });

  it("suggests the first topic for someone who hasn't started", () => {
    expect(buildSkillMap(topics, prereqs, new Map(), counts).suggestedId).toBe("a");
  });

  it("prefers a topic already in progress over a new one", () => {
    const map = buildSkillMap(topics, prereqs, perf([["a", "strong"], ["b", "strong"], ["c", "learning"]]), counts);
    expect(map.suggestedId).toBe("c");
  });

  it("suggests a new topic once its prerequisites are started", () => {
    const map = buildSkillMap(topics, prereqs, perf([["a", "strong"]]), counts);
    expect(map.suggestedId).toBe("b");
  });

  it("skips topics without questions and returns null when all are strong", () => {
    const map = buildSkillMap(topics, prereqs, perf([["a", "strong"], ["b", "strong"], ["c", "strong"]]), counts);
    expect(map.suggestedId).toBeNull();
  });
});

describe("Java topic graph", () => {
  const order = new Map(JAVA_TOPICS.map((t) => [t.id, t.order]));

  it("covers every topic and only known topics", () => {
    expect(Object.keys(JAVA_PREREQUISITES).sort()).toEqual([...order.keys()].sort());
  });

  it("only points to earlier topics, so it has no cycles", () => {
    for (const [id, reqs] of Object.entries(JAVA_PREREQUISITES)) {
      for (const r of reqs) expect(order.get(r)!, `${r} -> ${id}`).toBeLessThan(order.get(id)!);
    }
  });
});
