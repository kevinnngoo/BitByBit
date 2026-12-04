import type { LanguageId } from "./languages";
import type { QuestionCheck, QuestionInput } from "./schema";

/**
 * Authoring helpers for Python, JavaScript and SQL questions. As with the Java
 * helpers, the snippet a learner sees is generated from exactly what
 * `npm run verify:questions` runs, so the two can't drift apart.
 *
 * Error answers are written as:
 *   Python  "Raises KeyError"   JavaScript  "Throws TypeError"   SQL  "Error"
 */

const IDS = ["a", "b", "c", "d"] as const;

interface BaseInput {
  id: string;
  topic: string;
  subtopic?: string;
  difficulty: 1 | 2 | 3;
  prompt?: string;
  options: string[];
  correct: number;
  explanation: string;
  objective: string;
  tags?: string[];
}

function errorOf(language: LanguageId, answer: string): string | null {
  if (language === "python") return /^Raises (\w+)$/.exec(answer)?.[1] ?? null;
  if (language === "javascript") return /^Throws (\w+)$/.exec(answer)?.[1] ?? null;
  if (language === "sql") return answer === "Error" ? "error" : null;
  return null;
}

function build(language: LanguageId, q: BaseInput, code: string, program: string, stdin?: string): QuestionInput {
  const answer = q.options[q.correct];
  const error = errorOf(language, answer);
  const check: QuestionCheck = error
    ? { kind: "throws", program, exception: error }
    : { kind: "stdout", program, expected: answer, ...(stdin !== undefined ? { stdin } : {}) };
  return {
    id: q.id,
    language,
    topic: q.topic,
    subtopic: q.subtopic,
    difficulty: q.difficulty,
    type: "predict_output",
    prompt: q.prompt ?? (error ? "What happens when this runs?" : language === "sql" ? "What does this query return?" : "What does this print?"),
    code,
    codeOptions: true,
    options: q.options.map((text, i) => ({ id: IDS[i], text })),
    correctOptionId: IDS[q.correct],
    explanation: q.explanation,
    objective: q.objective,
    tags: q.tags ?? [],
    version: 1,
    checks: [check],
  };
}

/** Python "predict the output": `code` is the whole script. */
export function predictPy(q: BaseInput & { code: string; stdin?: string }): QuestionInput {
  return build("python", q, q.code, q.code, q.stdin);
}

/** JavaScript (Node) "predict the output": `code` is the whole script. */
export function predictJs(q: BaseInput & { code: string }): QuestionInput {
  return build("javascript", q, q.code, q.code);
}

// --- SQL ---------------------------------------------------------------------

export interface SqlTable {
  name: string;
  /** Column definitions, e.g. ["id integer", "name text"]. */
  columns: string[];
  rows: (string | number | boolean | null)[][];
}

function sqlLiteral(v: string | number | boolean | null): string {
  if (v === null) return "NULL";
  if (typeof v === "string") return `'${v.replace(/'/g, "''")}'`;
  return String(v);
}

/** Setup script for tables (CREATE + INSERT). */
export function sqlSetup(tables: SqlTable[]): string {
  return tables
    .map((t) => {
      const create = `CREATE TABLE ${t.name} (${t.columns.join(", ")});`;
      const insert = t.rows.length ? `INSERT INTO ${t.name} VALUES ${t.rows.map((r) => `(${r.map(sqlLiteral).join(", ")})`).join(", ")};` : "";
      return [create, insert].filter(Boolean).join("\n");
    })
    .join("\n");
}

/** Tables drawn as SQL comments, so learners see the data the query runs on. */
export function sqlPreview(tables: SqlTable[]): string {
  return tables
    .map((t) => {
      const headers = t.columns.map((c) => c.split(" ")[0]);
      const cells = t.rows.map((r) => r.map((v) => (v === null ? "NULL" : String(v))));
      const widths = headers.map((h, i) => Math.max(h.length, ...cells.map((r) => r[i].length)));
      const line = (vals: string[]) => `-- ${vals.map((v, i) => v.padEnd(widths[i])).join(" | ")}`.trimEnd();
      return [`-- ${t.name}`, line(headers), ...cells.map(line)].join("\n");
    })
    .join("\n--\n");
}

/**
 * SQL "what does this return": rows print one per line, columns joined by `|`,
 * NULL as `NULL`, booleans as true/false. Runs on PostgreSQL (PGlite).
 */
export function predictSql(q: BaseInput & { tables: SqlTable[]; query: string }): QuestionInput {
  const code = `${sqlPreview(q.tables)}\n\n${q.query.trim()}`;
  const program = `${sqlSetup(q.tables)}\n${q.query.trim()}`;
  return build("sql", q, code, program);
}

// --- Other question types ---------------------------------------------------

interface ChoiceInput extends Omit<QuestionInput, "options" | "correctOptionId" | "language" | "version" | "tags"> {
  options: string[];
  correct: number;
  tags?: string[];
}

/** Any other multiple-choice question in `language`, with explicit checks. */
export function choiceIn(language: LanguageId, q: ChoiceInput): QuestionInput {
  const { options, correct, tags, ...rest } = q;
  return {
    ...rest,
    language,
    options: options.map((text, i) => ({ id: IDS[i], text })),
    correctOptionId: IDS[correct],
    tags: tags ?? [],
    version: 1,
  };
}
