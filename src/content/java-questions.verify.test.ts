/**
 * Compiles and runs every question check with a real JDK.
 * Run with: npm run verify:questions  (requires `java` and `javac` on PATH)
 */
import { execFile, spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { QUESTIONS } from "./bank";
import type { QuestionCheck } from "./schema";

const exec = promisify(execFile);

interface RunResult {
  compiled: boolean;
  stdout: string;
  stderr: string;
  exitCode: number | null;
}

function runJava(dir: string, stdin?: string): Promise<{ stdout: string; stderr: string; code: number | null }> {
  return new Promise((resolve, reject) => {
    const child = spawn("java", ["-cp", dir, "Main"], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 15_000);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", reject);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr: stripToolOptions(stderr), code });
    });
    child.stdin.end(stdin ?? "");
  });
}

/** The JVM echoes JAVA_TOOL_OPTIONS on stderr in some environments. */
function stripToolOptions(s: string): string {
  return s
    .split("\n")
    .filter((l) => !l.startsWith("Picked up JAVA_TOOL_OPTIONS"))
    .join("\n");
}

async function compileAndRun(check: QuestionCheck): Promise<RunResult> {
  const dir = mkdtempSync(join(tmpdir(), "bitbybit-java-"));
  try {
    writeFileSync(join(dir, "Main.java"), check.program);
    try {
      await exec("javac", ["-d", dir, join(dir, "Main.java")]);
    } catch (e) {
      const err = e as { stderr?: string };
      return { compiled: false, stdout: "", stderr: stripToolOptions(err.stderr ?? ""), exitCode: null };
    }
    if (check.kind === "compiles" || check.kind === "compileError") {
      return { compiled: true, stdout: "", stderr: "", exitCode: 0 };
    }
    const r = await runJava(dir, check.kind === "stdout" ? check.stdin : undefined);
    return { compiled: true, stdout: r.stdout, stderr: r.stderr, exitCode: r.code };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const cases = QUESTIONS.filter((q) => q.language === "java").flatMap((q) => q.checks.map((check, i) => ({ id: `${q.id}#${i + 1} (${check.kind})`, check })));

describe("Java question checks (JDK)", () => {
  it.concurrent.each(cases)("$id", async ({ check }) => {
    const r = await compileAndRun(check);
    switch (check.kind) {
      case "compileError":
        expect(r.compiled, "expected a compile error").toBe(false);
        break;
      case "compiles":
        expect(r.compiled, r.stderr).toBe(true);
        break;
      case "stdout":
        expect(r.compiled, r.stderr).toBe(true);
        expect(r.exitCode, r.stderr).toBe(0);
        expect(r.stdout.replace(/\r\n/g, "\n").replace(/\n$/, "")).toBe(check.expected);
        break;
      case "stdoutMatches":
        expect(r.compiled, r.stderr).toBe(true);
        expect(r.exitCode, r.stderr).toBe(0);
        expect(r.stdout.replace(/\r\n/g, "\n").replace(/\n$/, "")).toMatch(new RegExp(`^(?:${check.pattern})$`));
        break;
      case "throws": {
        expect(r.compiled, r.stderr).toBe(true);
        expect(r.exitCode).not.toBe(0);
        const m = /Exception in thread "main" ([\w.$]+)/.exec(r.stderr);
        expect(m?.[1].split(".").pop(), r.stderr).toBe(check.exception);
        break;
      }
    }
  });
});
