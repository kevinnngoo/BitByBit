import { z } from "zod";
import { LANGUAGE_IDS, type LanguageId } from "./languages";

/**
 * Question bank format. Questions are original, versioned, and every
 * deterministic code question carries `checks` that are compiled and run
 * against a real JDK by `npm run verify:questions`.
 */

export const QUESTION_TYPES = [
  "predict_output",
  "spot_bug",
  "fill_blank",
  "concept",
  "choose_implementation",
  "data_structure",
  "complexity",
  "debugging",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  predict_output: "Predict the output",
  spot_bug: "Spot the bug",
  fill_blank: "Fill in the blank",
  concept: "Concept",
  choose_implementation: "Choose the implementation",
  data_structure: "Pick the data structure",
  complexity: "Complexity",
  debugging: "Debugging",
};

export const DIFFICULTY_LABELS = { 1: "Easy", 2: "Medium", 3: "Tricky" } as const;

const checkSchema = z.discriminatedUnion("kind", [
  /**
   * `program` is a complete program in the question's language (for SQL, a script
   * whose last statement is a query; rows print as `a|b`, one per line, NULL as `NULL`).
   * Program prints exactly `expected` (trailing newline ignored).
   */
  z.object({
    kind: z.literal("stdout"),
    program: z.string(),
    expected: z.string(),
    stdin: z.string().optional(),
  }),
  /** Program prints output matching `pattern` (a regular expression, full match). */
  z.object({ kind: z.literal("stdoutMatches"), program: z.string(), pattern: z.string() }),
  /** Program compiles but throws `exception` at runtime (Java simple class name, Python/JS error name, SQL: "error"). */
  z.object({ kind: z.literal("throws"), program: z.string(), exception: z.string() }),
  /** A wrong option, run in place: the program must fail or print something other than `expected`. */
  z.object({ kind: z.literal("stdoutNot"), program: z.string(), expected: z.string() }),
  z.object({ kind: z.literal("compiles"), program: z.string() }),
  z.object({ kind: z.literal("compileError"), program: z.string() }),
]);
export type QuestionCheck = z.infer<typeof checkSchema>;

export const questionSchema = z
  .object({
    id: z.string().regex(/^(java|py|js|sql)-[a-z0-9-]+$/),
    language: z.enum(LANGUAGE_IDS),
    topic: z.string(),
    subtopic: z.string().optional(),
    difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    type: z.enum(QUESTION_TYPES),
    prompt: z.string().min(10),
    code: z.string().optional(),
    /** Render option text as code (monospace, whitespace preserved). */
    codeOptions: z.boolean().optional(),
    options: z
      .array(z.object({ id: z.string().regex(/^[a-d]$/), text: z.string().min(1) }))
      .min(2)
      .max(4),
    correctOptionId: z.string(),
    explanation: z.string().min(20),
    objective: z.string().min(10),
    tags: z.array(z.string()).default([]),
    version: z.number().int().positive(),
    /** Machine verification. Empty only for conceptual questions that were reviewed by hand. */
    checks: z.array(checkSchema),
  })
  .refine((q) => q.options.some((o) => o.id === q.correctOptionId), {
    message: "correctOptionId must match an option",
  })
  .refine((q) => new Set(q.options.map((o) => o.id)).size === q.options.length, {
    message: "option ids must be unique",
  });

export type Question = z.infer<typeof questionSchema>;
export type QuestionInput = z.input<typeof questionSchema>;

export interface Topic {
  id: string;
  name: string;
  /** Curriculum order: lower topics come first. */
  order: number;
  /** Unit name on the learning path. */
  group: string;
  language: LanguageId;
}
