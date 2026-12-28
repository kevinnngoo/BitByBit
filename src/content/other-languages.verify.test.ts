/**
 * Runs every Python, JavaScript and SQL question check for real:
 * Python with `python3`, JavaScript with this Node, SQL on PostgreSQL (PGlite).
 * Run with: npm run verify:questions
 */
import { PGlite } from "@electric-sql/pglite";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { QUESTIONS } from "./bank";
import type { QuestionCheck } from "./schema";

interface Run {
  stdout: string;
  stderr: string;
  code: number | null;
}

function run(cmd: string, args: string[], stdin = ""): Promise<Run> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, PYTHONHASHSEED: "0", NODE_OPTIONS: "" } });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 15_000);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, code });
    });
    child.stdin.end(stdin);
  });
}

const normalize = (s: string) => s.replace(/\r\n/g, "\n").replace(/\n$/, "");

// On Windows `python3` is usually the Microsoft Store placeholder; `python` is the real one.
const PYTHON = process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3");

async function runScript(language: "python" | "javascript", check: QuestionCheck): Promise<Run & { syntaxOk: boolean }> {
  const dir = mkdtempSync(join(tmpdir(), "bitbybit-"));
  try {
    const file = join(dir, language === "python" ? "main.py" : "main.js");
    writeFileSync(file, check.program);
    const syntax =
      language === "python" ? await run(PYTHON, ["-m", "py_compile", file]) : await run(process.execPath, ["--check", file]);
    if (syntax.code !== 0) return { ...syntax, syntaxOk: false };
    if (check.kind === "compiles" || check.kind === "compileError") return { ...syntax, syntaxOk: true };
    const r = language === "python" ? await run(PYTHON, [file], check.kind === "stdout" ? check.stdin : "") : await run(process.execPath, [file]);
    return { ...r, syntaxOk: true };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function thrownName(language: "python" | "javascript", stderr: string): string | undefined {
  // Python: last line "KeyError: 'x'". Node: "TypeError: ..." after the stack header.
  const re = language === "python" ? /^(\w+)(?::|$)/m : /^(\w*Error)\b/m;
  const lines = stderr.trim().split("\n");
  const candidates = language === "python" ? [lines.at(-1) ?? ""] : lines;
  for (const l of candidates) {
    const m = re.exec(l.trim());
    if (m) return m[1];
  }
  return undefined;
}

function formatRows(rows: Record<string, unknown>[]): string {
  return rows
    .map((r) =>
      Object.values(r)
        .map((v) => (v === null ? "NULL" : typeof v === "boolean" ? String(v) : String(v)))
        .join("|"),
    )
    .join("\n");
}

// Starting PostgreSQL takes about a second, so all checks share one and each begins with an empty schema.
const db = new PGlite();
afterAll(() => db.close());

async function runSql(program: string): Promise<{ ok: true; out: string } | { ok: false; error: string }> {
  await db.exec("ROLLBACK; DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  await db.exec("DISCARD ALL");
  try {
    const results = await db.exec(program);
    const last = results.at(-1);
    const names = (last?.fields ?? []).map((f) => f.name);
    if (new Set(names).size !== names.length) {
      return { ok: false, error: `Duplicate column names (${names.join(", ")}): alias them so every column prints` };
    }
    return { ok: true, out: formatRows((last?.rows ?? []) as Record<string, unknown>[]) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

const scripted = QUESTIONS.filter((q) => q.language === "python" || q.language === "javascript").flatMap((q) =>
  q.checks.map((check, i) => ({ id: `${q.id}#${i + 1} (${check.kind})`, language: q.language as "python" | "javascript", check })),
);

const sql = QUESTIONS.filter((q) => q.language === "sql").flatMap((q) =>
  q.checks.map((check, i) => ({ id: `${q.id}#${i + 1} (${check.kind})`, check })),
);

describe("Python and JavaScript question checks", () => {
  it.concurrent.each(scripted)("$id", async ({ language, check }) => {
    const r = await runScript(language, check);
    switch (check.kind) {
      case "compileError":
        expect(r.syntaxOk, "expected a syntax error").toBe(false);
        break;
      case "compiles":
        expect(r.syntaxOk, r.stderr).toBe(true);
        break;
      case "stdout":
        expect(r.code, r.stderr).toBe(0);
        expect(normalize(r.stdout)).toBe(check.expected);
        break;
      case "stdoutNot":
        expect(r.syntaxOk && r.code === 0 && normalize(r.stdout) === check.expected, "this wrong option also works").toBe(false);
        break;
      case "stdoutMatches":
        expect(r.code, r.stderr).toBe(0);
        expect(normalize(r.stdout)).toMatch(new RegExp(`^(?:${check.pattern})$`));
        break;
      case "throws":
        expect(r.syntaxOk, r.stderr).toBe(true);
        expect(r.code, "expected an uncaught error").not.toBe(0);
        expect(thrownName(language, r.stderr), r.stderr).toBe(check.exception);
        break;
    }
  });
});

describe("SQL question checks (PostgreSQL via PGlite)", () => {
  it.each(sql)("$id", async ({ check }) => {
    const r = await runSql(check.program);
    if (check.kind === "throws") {
      expect(r.ok, "expected the script to fail").toBe(false);
    } else if (check.kind === "stdout") {
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      if (r.ok) expect(r.out).toBe(check.expected);
    } else if (check.kind === "stdoutNot") {
      expect(r.ok && r.out === check.expected, "this wrong option also works").toBe(false);
    } else if (check.kind === "stdoutMatches") {
      expect(r.ok, r.ok ? "" : r.error).toBe(true);
      if (r.ok) expect(r.out).toMatch(new RegExp(`^(?:${check.pattern})$`));
    } else {
      throw new Error(`Unsupported SQL check kind: ${check.kind}`);
    }
  });
});
