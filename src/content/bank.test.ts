import { describe, expect, it } from "vitest";
import { QUESTIONS, availableTopics, questionsFor } from "./bank";
import { LANGUAGE_IDS, LANGUAGES } from "./languages";
import { TOPIC_BY_ID } from "./topics";

describe("question bank", () => {
  it("has at least 100 Java questions and 20+ in every other language", () => {
    expect(questionsFor("java").length).toBeGreaterThanOrEqual(100);
    for (const l of LANGUAGE_IDS) expect(questionsFor(l).length, l).toBeGreaterThanOrEqual(20);
  });

  it("keeps every question's id prefix, topic and language consistent", () => {
    for (const q of QUESTIONS) {
      expect(q.id.startsWith(LANGUAGES[q.language].questionPrefix), q.id).toBe(true);
      expect(TOPIC_BY_ID.get(q.topic)?.language, q.id).toBe(q.language);
    }
  });

  it("gives every topic in every language at least 3 questions", () => {
    for (const l of LANGUAGE_IDS) {
      for (const t of availableTopics(l)) expect(questionsFor(l).filter((q) => q.topic === t.id).length, t.id).toBeGreaterThanOrEqual(3);
    }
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
            ? correct === `Throws ${c.exception}` || correct === `Raises ${c.exception}` || (c.exception === "error" && correct === "Error")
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

  it("gives beginners enough to start every Python, JavaScript and SQL topic", () => {
    for (const l of ["python", "javascript", "sql"] as const) {
      for (const t of availableTopics(l)) {
        const inTopic = questionsFor(l).filter((q) => q.topic === t.id);
        expect(inTopic.length, t.id).toBeGreaterThanOrEqual(5);
        expect(inTopic.filter((q) => q.difficulty === 1).length, `${t.id}: easy`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("tests every option of the fill-in questions, right and wrong", () => {
    for (const q of QUESTIONS.filter((q) => q.checks.some((c) => c.kind === "stdoutNot"))) {
      expect(q.checks.filter((c) => c.kind === "stdout"), q.id).toHaveLength(1);
      expect(q.checks, q.id).toHaveLength(q.options.length);
      expect(q.code, q.id).toContain("____");
    }
  });
});
