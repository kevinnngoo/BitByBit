import type { LocalDate } from "@/lib/dates";
import type { ActionContext } from "./state";
import type { EffectiveCompletion } from "./credit";
import type { Completion, CompletionLevel, Habit, Schedule } from "./types";

let counter = 0;
export const newId = () => `id-${++counter}`;

export function ctxFor(today: LocalDate, time = "12:00:00"): ActionContext {
  return { today, now: `${today}T${time}.000Z`, newId, deviceId: "test-device" };
}

export function makeHabit(overrides: Partial<Habit> & { schedule?: Schedule } = {}): Habit {
  const { schedule, ...rest } = overrides;
  const createdOn = rest.createdOn ?? "2026-11-02";
  return {
    id: "h1",
    name: "Test habit",
    category: "custom",
    icon: "sparkles",
    color: "teal",
    minimumGoal: { label: "Do a little" },
    fullGoal: { label: "Do a lot" },
    archived: false,
    isExample: false,
    createdAt: `${createdOn}T08:00:00.000Z`,
    createdOn,
    scheduleHistory: [{ effectiveFrom: createdOn, schedule: schedule ?? { kind: "daily" } }],
    ...rest,
  };
}

export function done<S extends EffectiveCompletion["source"] = "manual">(
  habitId: string,
  date: LocalDate,
  level: CompletionLevel = "minimum",
  source: S = "manual" as S,
): S extends Completion["source"] ? Completion : EffectiveCompletion {
  return {
    id: `${habitId}-${date}-${source}`,
    habitId,
    date,
    level,
    source,
    createdAt: `${date}T12:00:00.000Z`,
    updatedAt: `${date}T12:00:00.000Z`,
  } as never;
}
