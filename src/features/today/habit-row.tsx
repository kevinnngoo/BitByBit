"use client";

import { Check, CheckCheck, Flame, NotebookPen } from "lucide-react";
import Link from "next/link";
import { HabitIcon } from "@/components/habit-icon";
import { Pill } from "@/components/ui/primitives";
import { completionsOn, type CompletionIndex } from "@/domain/completions";
import { dayStatus, streakInfo, weekProgress, type ProgressContext } from "@/domain/progress";
import { describeSchedule, scheduleOn } from "@/domain/schedule";
import { setManualCompletion } from "@/domain/state";
import type { CompletionLevel, Habit } from "@/domain/types";
import { formatDate, type LocalDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { dispatch } from "@/store/app-store";
import { DAY_STATE_LABEL, DayGlyph } from "../calendar/day-glyph";

const SOURCE_LABEL = { challenge: "daily challenge", session: "coding session", entry: "journal entry", manual: "you" } as const;

export function HabitRow({
  habit,
  ctx,
  date,
  extra,
  onAddDetails,
  hasEntries = false,
}: {
  habit: Habit;
  ctx: ProgressContext;
  date: LocalDate;
  extra?: React.ReactNode;
  /** Open the journal entry form; `noteOnly` after a quick log. */
  onAddDetails?: (noteOnly: boolean) => void;
  hasEntries?: boolean;
}) {
  const status = dayStatus(habit, date, ctx);
  const week = weekProgress(habit, ctx);
  const streak = streakInfo(habit, ctx);
  const records = completionsOn(ctx.index as CompletionIndex, habit.id, date);
  const manual = records.find((r) => r.source === "manual");
  const automatic = records.filter((r) => r.source !== "manual");
  const autoLevel = automatic.some((r) => r.level === "full") ? "full" : automatic.length ? "minimum" : null;

  function toggle(level: CompletionLevel) {
    dispatch((s, c) => setManualCompletion(s, habit.id, date, manual?.level === level ? null : level, c));
  }

  const schedule = scheduleOn(habit, date);
  const weekLabel =
    schedule.kind === "weeklyTarget" ? `${week.done} of ${week.target} this week` : `${week.done} of ${week.target} scheduled days this week`;

  return (
    <li className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-line bg-surface p-4 shadow-sm sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <HabitIcon icon={habit.icon} color={habit.color} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-semibold text-ink">
              <Link href={`/habit?id=${encodeURIComponent(habit.id)}`} className="hover:underline">
                {habit.name}
              </Link>
            </h3>
            {habit.isExample && <Pill>Example</Pill>}
            {status.optional && <Pill tone="accent">Bonus day</Pill>}
            {streak.current > 1 && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-xp" title={`Current streak: ${streak.current} ${streak.unit}s in a row`}>
                <Flame size={13} aria-hidden="true" />
                {streak.current} {streak.unit}s
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-muted">
            <span className="font-medium text-ink/80">Min:</span> {habit.minimumGoal.label}
            {habit.fullGoal && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-medium text-ink/80">Full:</span> {habit.fullGoal.label}
              </>
            )}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <ul className="flex gap-1" aria-label={`${habit.name} this week: ${weekLabel}`}>
              {week.days.map((d) => (
                <li key={d.date} title={`${formatDate(d.date, { weekday: "short", month: "short", day: "numeric" })}: ${DAY_STATE_LABEL[d.status.state]}`}>
                  <DayGlyph state={d.date > ctx.today ? "future" : d.status.state} size={12} />
                  <span className="sr-only">
                    {formatDate(d.date, { weekday: "long" })}: {DAY_STATE_LABEL[d.status.state]}
                  </span>
                </li>
              ))}
            </ul>
            <span className="text-xs text-faint">
              {describeSchedule(schedule)} · {weekLabel}
            </span>
          </div>
          {onAddDetails && (
            <button type="button" onClick={() => onAddDetails(!!manual && !hasEntries)} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink">
              <NotebookPen size={13} aria-hidden="true" />
              {manual && !hasEntries ? "Add a note?" : "Add details"}
            </button>
          )}
          {autoLevel && (
            <p className="mt-1.5 text-xs text-accent">
              {autoLevel === "full" ? "Full goal" : "Minimum"} completed by your {SOURCE_LABEL[automatic.find((r) => r.level === autoLevel)!.source]}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:justify-end">
        {extra}
        <div role="group" aria-label={`Log ${habit.name}`} className="flex overflow-hidden rounded-lg border border-line">
          <LevelButton
            label="Min"
            fullLabel={`Min: mark ${habit.name} minimum goal done`}
            pressed={manual?.level === "minimum"}
            satisfied={status.level !== null}
            onClick={() => toggle("minimum")}
            icon={<Check size={15} aria-hidden="true" />}
          />
          {habit.fullGoal && (
            <LevelButton
              label="Full"
              fullLabel={`Full: mark ${habit.name} full goal done`}
              pressed={manual?.level === "full"}
              satisfied={status.level === "full"}
              onClick={() => toggle("full")}
              icon={<CheckCheck size={15} aria-hidden="true" />}
              divider
            />
          )}
        </div>
      </div>
    </li>
  );
}

function LevelButton({
  label,
  fullLabel,
  pressed,
  satisfied,
  onClick,
  icon,
  divider,
}: {
  label: string;
  fullLabel: string;
  pressed: boolean;
  satisfied: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  divider?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={fullLabel}
      title={pressed ? "Tap again to undo" : undefined}
      className={cn(
        "flex h-10 min-w-16 items-center justify-center gap-1.5 px-3 text-sm font-semibold transition-colors duration-[var(--dur-fast)]",
        divider && "border-l border-line",
        pressed ? "bg-accent-fill text-accent-ink" : satisfied ? "bg-accent-soft text-accent" : "bg-surface text-muted hover:bg-surface-2 hover:text-ink",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
