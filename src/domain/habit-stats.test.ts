import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/content/bank";
import { habitStats, journalDays, programmingSummary } from "./habit-stats";
import {
  addEntry,
  addSession,
  codingHabit,
  completeOnboarding,
  createInitialState,
  dailyAttempt,
  setManualCompletion,
  startDailyChallenge,
  submitAnswer,
} from "./state";
import { ctxFor } from "./test-helpers";
import type { AppState } from "./types";

const TODAY = "2026-12-10";
const c = ctxFor(TODAY);

function setup(): AppState {
  const ctx = ctxFor("2026-09-01");
  return completeOnboarding(
    createInitialState(ctx.now, "UTC"),
    { learningTopics: [], dailyMinutes: 30, codingSchedule: { kind: "daily" }, extras: ["reading", "fitness"], language: "java" },
    ctx,
  );
}
const reading = (s: AppState) => s.habits.find((h) => h.category === "reading")!;

function readingLog(): AppState {
  let s = setup();
  const id = reading(s).id;
  s = addEntry(s, { habitId: id, date: TODAY, quantity: 15, title: "Atomic Habits", detail: "Ch. 3", note: "Make it obvious", counts: "minimum" }, c);
  s = addEntry(s, { habitId: id, date: TODAY, quantity: 5, title: "Atomic Habits", counts: "minimum" }, c);
  s = addEntry(s, { habitId: id, date: "2026-12-08", quantity: 10, title: "Atomic Habits", counts: "minimum" }, c);
  s = addEntry(s, { habitId: id, date: "2026-11-01", quantity: 40, title: "Clean Code", counts: "minimum" }, c); // outside 30d, no credit
  s = setManualCompletion(s, id, "2026-12-09", "minimum", c); // quick log, no details
  return s;
}

describe("habit stats", () => {
  it("counts days logged and pages within the range", () => {
    const s = readingLog();
    const week = habitStats(s, reading(s), 7, TODAY, 1);
    expect(week.daysLogged).toBe(3); // 8th (entry), 9th (quick Min), 10th (entries)
    expect(week.total).toEqual({ value: 30, unit: "pages" });
    expect(week.titles).toEqual(["Atomic Habits"]);
    expect(week.buckets).toHaveLength(7);
    expect(week.buckets.at(-1)).toEqual({ label: "2026-12-10", value: 20 });
  });

  it("includes month-old entries in lifetime totals even though they earned no credit", () => {
    const s = readingLog();
    const all = habitStats(s, reading(s), "all", TODAY, 1);
    expect(all.total).toEqual({ value: 70, unit: "pages" });
    expect(all.daysLogged).toBe(4);
    expect(all.titles.sort()).toEqual(["Atomic Habits", "Clean Code"]);
    expect(habitStats(s, reading(s), 30, TODAY, 1).total?.value).toBe(30);
  });

  it("groups longer ranges into weeks and months", () => {
    const s = readingLog();
    expect(habitStats(s, reading(s), 90, TODAY, 1).buckets.length).toBeGreaterThanOrEqual(13);
    expect(habitStats(s, reading(s), 365, TODAY, 1).buckets.length).toBeGreaterThanOrEqual(52);
    const months = habitStats(s, reading(s), "all", TODAY, 1).buckets;
    expect(months.at(-1)).toEqual({ label: "2026-12", value: 30 });
  });

  it("reports the most recent book as currently reading", () => {
    const s = readingLog();
    expect(habitStats(s, reading(s), 7, TODAY, 1).latestTitle).toBe("Atomic Habits");
  });
});

describe("journal", () => {
  it("lists days newest first with their level, entries and quick logs", () => {
    const s = readingLog();
    const days = journalDays(s, reading(s), TODAY);
    expect(days.map((d) => d.date)).toEqual([TODAY, "2026-12-09", "2026-12-08", "2026-11-01"]);
    expect(days[0].level).toBe("full");
    expect(days[0].records).toHaveLength(2);
    expect(days[1]).toMatchObject({ level: "minimum", records: [] });
    expect(days[3].level).toBeNull();
  });

  it("shows the daily challenge and sessions on the programming journal", () => {
    let s = startDailyChallenge(setup(), c);
    const attempt = dailyAttempt(s, TODAY)!;
    for (const qid of attempt.questionIds) {
      const q = QUESTIONS.find((x) => x.id === qid)!;
      s = submitAnswer(s, attempt.id, qid, q.correctOptionId, c);
    }
    s = addSession(s, { date: TODAY, durationMinutes: 30, activity: "project", project: "BitByBit", language: "java", notes: "Merge tests" }, c);
    const [day] = journalDays(s, codingHabit(s)!, TODAY);
    expect(day.date).toBe(TODAY);
    expect(day.challenge).toMatchObject({ language: "java", total: 5 });
    expect(day.records).toHaveLength(1);
  });
});

describe("programming summary", () => {
  it("adds up time, projects and languages from sessions in range", () => {
    let s = setup();
    s = addSession(s, { date: TODAY, durationMinutes: 30, activity: "project", project: "BitByBit", language: "java" }, c);
    s = addSession(s, { date: "2026-12-09", durationMinutes: 20, activity: "tutorial", language: "sql" }, c);
    s = addSession(s, { date: "2026-10-01", durationMinutes: 60, activity: "project", project: "Old thing", language: "java" }, c);
    const week = programmingSummary(s, 7, TODAY);
    expect(week.minutes).toBe(50);
    expect(week.projects).toEqual(["BitByBit"]);
    expect(week.minutesByLanguage).toEqual({ java: 30, sql: 20 });
    expect(programmingSummary(s, "all", TODAY).minutes).toBe(110);
  });
});

describe("journal reach", () => {
  it("lists every day with activity, however old", () => {
    let s = setup();
    const id = s.habits.find((h) => h.category === "reading")!.id;
    for (let i = 0; i < 200; i++) s = addEntry(s, { habitId: id, date: `20${String(10 + Math.floor(i / 12)).padStart(2, "0")}-${String((i % 12) + 1).padStart(2, "0")}-01`, note: `n${i}`, counts: "none" }, c);
    expect(journalDays(s, s.habits.find((h) => h.id === id)!, TODAY)).toHaveLength(200);
  });
});
