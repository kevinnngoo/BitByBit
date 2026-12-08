import { describe, expect, it } from "vitest";
import { QUESTIONS, availableTopics, questionsFor } from "./bank";
import { LANGUAGE_IDS, LANGUAGES } from "./languages";
import { TOPIC_BY_ID } from "./topics";
import { LESSON_QUESTION_COUNT } from "@/domain/path";

describe("question bank", () => {
  it("has at least 120 Java questions and 48+ in every other language", () => {
    expect(questionsFor("java").length).toBeGreaterThanOrEqual(120);
    for (const l of LANGUAGE_IDS) expect(questionsFor(l).length, l).toBeGreaterThanOrEqual(48);
  });

  it("keeps every question's id prefix, topic and language consistent", () => {
    for (const q of QUESTIONS) {
      expect(q.id.startsWith(LANGUAGES[q.language].questionPrefix), q.id).toBe(true);
      expect(TOPIC_BY_ID.get(q.topic)?.language, q.id).toBe(q.language);
    }
  });

  it("gives every skill in every language a full lesson (LESSON_QUESTION_COUNT questions)", () => {
    for (const l of LANGUAGE_IDS) {
      for (const t of availableTopics(l)) expect(questionsFor(l).filter((q) => q.topic === t.id).length, t.id).toBeGreaterThanOrEqual(LESSON_QUESTION_COUNT);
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
});
