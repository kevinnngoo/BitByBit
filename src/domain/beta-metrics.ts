import { diffDays, localDateInZone, type LocalDate } from "@/lib/dates";
import type { AppState } from "./types";

/**
 * Anonymous daily counters for the beta. Each event is sent at most once per device per day,
 * carries no ids or content, and is aggregated on the server into (day, event, count).
 * Keep this list in sync with the check constraint in the beta_telemetry migration.
 */
export const METRIC_EVENTS = [
  "active_day",
  "active_day_installed",
  "new_profile",
  "returned_day_1",
  "returned_week_2",
  "returned_month_2",
  "daily_challenge_done",
  "habit_logged",
  "practice_done",
  "session_logged",
] as const;
export type MetricEvent = (typeof METRIC_EVENTS)[number];

/** Which events today's activity accounts for. Pure: derived from state, never stored in it. */
export function metricEventsFor(state: AppState, today: LocalDate, installed: boolean): MetricEvent[] {
  if (!state.profile.onboardingCompleted) return [];
  const events: MetricEvent[] = ["active_day"];
  if (installed) events.push("active_day_installed");

  const startedOn = localDateInZone(state.profile.timeZone, new Date(state.profile.createdAt));
  const age = diffDays(startedOn, today);
  if (age === 0) events.push("new_profile");
  else if (age === 1) events.push("returned_day_1");
  else if (age >= 7 && age < 14) events.push("returned_week_2");
  else if (age >= 30 && age < 60) events.push("returned_month_2");

  const doneToday = (kind: "daily" | "practice") => state.attempts.some((a) => a.kind === kind && a.date === today && a.completedAt);
  if (doneToday("daily")) events.push("daily_challenge_done");
  if (state.completions.some((c) => c.date === today && c.source === "manual") || state.entries.some((e) => e.date === today)) events.push("habit_logged");
  if (doneToday("practice")) events.push("practice_done");
  if (state.sessions.some((s) => s.date === today)) events.push("session_logged");
  return events;
}
