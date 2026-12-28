/** Runs supabase/queries/learning.sql on made-up answer histories with known results. */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const QUERIES = readFileSync(join(__dirname, "..", "queries", "learning.sql"), "utf8")
  .split(/^-- (?=\d\. )/m)
  .slice(1)
  .map((q) => `-- ${q}`);

let db: PGlite;
const run = async (n: number) => (await db.query<Record<string, unknown>>(QUERIES[n - 1])).rows;

const attempt = (date: string, answers: [string, boolean][], extra: object = {}) => ({
  kind: "daily", date, contentVersion: 2, completedAt: `${date}T09:10:00Z`, ...extra,
  answers: answers.map(([questionId, correct], i) => ({ questionId, correct, answeredAt: `${date}T09:${String(i).padStart(2, "0")}:00Z` })),
});

async function reset(people: object[][]) {
  await db.exec("truncate public.user_state, public.feedback");
  for (const [i, attempts] of people.entries()) {
    await db.query("insert into public.user_state values ($1, $2)", [`00000000-0000-0000-0000-00000000000${i}`, JSON.stringify({ attempts })]);
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec("create table public.user_state (user_id uuid primary key, state jsonb not null); create table public.feedback (question_id text);");
}, 60_000);
afterAll(() => db.close());

describe("learning queries", () => {
  it("1: measures recall on later days, ignoring second tries on the same day", async () => {
    await reset(
      [0, 1, 2, 3, 4].map((i) => [
        attempt("2026-12-01", [["q", false], ["q", true]]),
        attempt("2026-12-02", [["q", i !== 0]]), // 4 of 5 right after one day
        attempt("2026-12-10", [["q", true]]),
      ]),
    );
    const rows = await run(1);
    expect(rows).toContainEqual(expect.objectContaining({ before: "missed it last time", last_seen: "1-2 days", people: 5, percent_right: "80" }));
  });

  it("1: hides groups of fewer than five people", async () => {
    await reset([0, 1, 2, 3].map(() => [attempt("2026-12-01", [["q", false]]), attempt("2026-12-02", [["q", true]])]));
    expect(await run(1)).toEqual([]);
  });

  it("2: compares the same new question for newer and more experienced people", async () => {
    const practice = (n: number): [string, boolean][] => Array.from({ length: n }, (_, i) => [`other-${i}`, true]);
    await reset([
      ...[0, 1, 2, 3, 4].map((i) => [attempt("2026-12-01", [["q", i < 2]])]), //                                              40% early
      ...[5, 6, 7, 8, 9].map((i) => [attempt("2026-12-01", practice(50)), attempt("2026-12-02", practice(100).slice(50)), attempt("2026-12-03", [["q", i < 9]])]), // 80% later
    ]);
    expect(await run(2)).toEqual([{ questions_compared: 1, percent_right_early: "40", percent_right_later: "80" }]);
  });

  it("3: flags questions almost everyone misses, with their reports", async () => {
    await reset([0, 1, 2, 3, 4].map((i) => [attempt("2026-12-01", [["hard", i === 0], ["fine", i < 3]])]));
    await db.exec("insert into public.feedback values ('hard')");
    const rows = await run(3);
    expect(rows[0]).toMatchObject({ question: "hard", percent_right_first_time: "20", problem_reports: 1 });
    expect(rows[0].verdict).toMatch(/read it/);
    expect(rows[1]).toMatchObject({ question: "fine", verdict: "ok" });
  });

  it("4: compares finished dailies by bank version, leaving out practice", async () => {
    await reset(
      [0, 1, 2, 3, 4].map((i) => [
        attempt("2026-12-01", [["q", true]], { contentVersion: 1, ...(i === 0 ? { completedAt: undefined } : {}) }),
        attempt("2026-12-02", [["q", true]]),
        attempt("2026-12-02", [["q", true]], { kind: "practice", completedAt: undefined }),
      ]),
    );
    expect(await run(4)).toEqual([
      expect.objectContaining({ bank_version: "1", percent_finished: "80" }),
      expect.objectContaining({ bank_version: "2", percent_finished: "100" }),
    ]);
  });
});
