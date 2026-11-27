import type { QuestionInput } from "./schema";

/** Helpers for authoring Java questions whose displayed code is exactly the code that gets verified. */

export interface ProgramParts {
  imports?: string[];
  /** Static members placed inside `Main` (helper methods). */
  members?: string;
  /** Extra top-level types placed after `Main`. */
  types?: string;
}

export const UTIL = ["java.util.*"];

/** Wrap snippet statements in a runnable `Main` class. */
export function program(body: string, parts: ProgramParts = {}): string {
  return [
    ...(parts.imports ?? []).map((i) => `import ${i};`),
    "public class Main {",
    parts.members ?? "",
    "  public static void main(String[] args) throws Exception {",
    body,
    "  }",
    "}",
    parts.types ?? "",
  ].join("\n");
}

/** Snippet that shows supporting types, then the statements run in main. */
export function withTypes(types: string, body: string): string {
  return `${types.trim()}\n\n// inside main:\n${body.trim()}`;
}

/** Snippet that shows static helper methods, then the statements run in main. */
export function withMembers(members: string, body: string): string {
  return `${members.trim()}\n\n// inside main:\n${body.trim()}`;
}

const IDS = ["a", "b", "c", "d"] as const;

interface PredictInput {
  id: string;
  topic: string;
  subtopic?: string;
  difficulty: 1 | 2 | 3;
  prompt?: string;
  /** Statements run inside main. */
  body: string;
  parts?: ProgramParts;
  stdin?: string;
  /** Answer texts. An answer "Throws XException" is verified as a runtime exception. */
  options: string[];
  correct: number;
  explanation: string;
  objective: string;
  tags?: string[];
}

/**
 * "Predict the output" question. The snippet shown is generated from the same
 * body/parts that are compiled and run, so they can't drift apart.
 */
export function predict(q: PredictInput): QuestionInput {
  const parts = q.parts ?? {};
  const code = parts.types ? withTypes(parts.types, q.body) : parts.members ? withMembers(parts.members, q.body) : q.body;
  const answer = q.options[q.correct];
  const thrown = /^Throws (\w+)$/.exec(answer);
  const prog = program(q.body, parts);
  return {
    id: q.id,
    language: "java",
    topic: q.topic,
    subtopic: q.subtopic,
    difficulty: q.difficulty,
    type: "predict_output",
    prompt: q.prompt ?? (thrown ? "What happens when this runs?" : "What does this print?"),
    code,
    codeOptions: true,
    options: q.options.map((text, i) => ({ id: IDS[i], text })),
    correctOptionId: IDS[q.correct],
    explanation: q.explanation,
    objective: q.objective,
    tags: q.tags ?? [],
    version: 1,
    checks: [
      thrown
        ? { kind: "throws", program: prog, exception: thrown[1] }
        : { kind: "stdout", program: prog, expected: answer, ...(q.stdin !== undefined ? { stdin: q.stdin } : {}) },
    ],
  };
}

interface ChoiceInput extends Omit<QuestionInput, "options" | "correctOptionId" | "language" | "version" | "tags"> {
  options: string[];
  correct: number;
  tags?: string[];
}

/** Any other multiple-choice question, with explicit checks. */
export function choice(q: ChoiceInput): QuestionInput {
  const { options, correct, tags, ...rest } = q;
  return {
    ...rest,
    language: "java",
    options: options.map((text, i) => ({ id: IDS[i], text })),
    correctOptionId: IDS[correct],
    tags: tags ?? [],
    version: 1,
  };
}
