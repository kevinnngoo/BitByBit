import { describe, expect, it } from "vitest";
import { QUESTIONS } from "./bank";
import { TOPIC_BY_ID } from "./java-topics";

describe("Java question bank", () => {
  it("has at least 100 questions", () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(100);
  });

  it("has unique ids", () => {
    const ids = QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses only known topics", () => {
    for (const q of QUESTIONS) expect(TOPIC_BY_ID.has(q.topic), q.id).toBe(true);
  });

  it("has unique option texts per question", () => {
    for (const q of QUESTIONS) {
      const texts = q.options.map((o) => o.text);
      expect(new Set(texts).size, q.id).toBe(texts.length);
    }
  });

  it("machine-verifies every predict-the-output question against its marked answer", () => {
    for (const q of QUESTIONS.filter((q) => q.type === "predict_output")) {
      const correct = q.options.find((o) => o.id === q.correctOptionId)!.text;
      const match = q.checks.some((c) =>
        c.kind === "stdout"
          ? c.expected === correct
          : c.kind === "throws"
            ? correct === `Throws ${c.exception}`
            : c.kind === "stdoutMatches", // nondeterministic output (e.g. hash codes), described in words

      );
      expect(match, `${q.id}: no check produces "${correct}"`).toBe(true);
    }
  });

  it("only leaves conceptual questions without machine checks", () => {
    const allowed = new Set(["concept", "complexity", "data_structure", "debugging"]);
    for (const q of QUESTIONS.filter((q) => q.checks.length === 0)) {
      expect(allowed.has(q.type), `${q.id} (${q.type}) needs checks`).toBe(true);
    }
  });
});
