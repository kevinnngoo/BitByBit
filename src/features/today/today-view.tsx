"use client";

import { languageName } from "@/content/languages";
import { effectiveCompletions } from "@/domain/credit";
import { ArrowRight, Clock, Code, Timer } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bit } from "@/components/brand/bit";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, Pill, SectionTitle } from "@/components/ui/primitives";
import { attemptScore, currentQuestionIndex } from "@/domain/challenge";
import { indexCompletions, levelOn } from "@/domain/completions";
import { combinedConsistency, consistency, dayStatus, isDueOn, streakInfo, type ProgressContext } from "@/domain/progress";
import { codingHabit, dailyAttempt } from "@/domain/state";
import type { AppState, Habit } from "@/domain/types";
import { dailyChallengeXp } from "@/domain/xp";
import type { LocalDate } from "@/lib/dates";
import { useStore, useToday } from "@/store/app-store";
import { BitCalendar } from "../calendar/bit-calendar";
import { SessionDialog } from "../sessions/session-dialog";
import { EntryDialog, type EntryDialogTarget } from "../journal/entry-dialog";
import { HabitRow } from "./habit-row";

function greeting(hour: number) {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function TodayView() {
  const snap = useStore();
  const state = snap.status === "ready" ? snap.state : null;
  const clock = useToday(state);
  if (!state || !clock) return null;
  return <Today state={state} today={clock.today} hour={clock.hour} />;
}

function Today({ state, today, hour }: { state: AppState; today: LocalDate; hour: number }) {
  const [sessionOpen, setSessionOpen] = useState(false);
  const [entryTarget, setEntryTarget] = useState<EntryDialogTarget | null>(null);
  const ctx: ProgressContext = useMemo(
    () => ({ index: indexCompletions(effectiveCompletions(state)), today, weekStartsOn: state.profile.weekStartsOn }),
    [state, today],
  );

  const active = state.habits.filter((h) => !h.archived);
  const due = active.filter((h) => isDueOn(h, today, ctx) || dayStatus(h, today, ctx).level);
  const resting = active.filter((h) => !due.includes(h) && h.createdOn <= today);
  const coding = codingHabit(state);
  const overall = combinedConsistency(active.map((h) => consistency(h, ctx)));
  const doneToday = active.filter((h) => levelOn(ctx.index, h.id, today)).length;

  const streak = coding ? streakInfo(coding, ctx) : null;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm font-medium text-muted">
          {greeting(hour)}
          {state.profile.displayName ? `, ${state.profile.displayName}` : ""}.
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.01em] text-ink sm:text-[1.75rem]">Become better, bit by bit.</h1>
        {coding?.identity && <p className="mt-1.5 text-[0.9375rem] text-muted">{coding.identity}</p>}
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="flex min-w-0 flex-col gap-6">
      <NextBit state={state} today={today} ctx={ctx} coding={coding} onLogSession={() => setSessionOpen(true)} />

      <section aria-labelledby="today-habits">
        <SectionTitle
          id="today-habits"
          action={
            <span className="text-xs font-medium text-muted">
              {doneToday} of {due.length} done today
            </span>
          }
        >
          Today
        </SectionTitle>
        {due.length === 0 ? (
          <Card className="flex items-center gap-3 text-sm text-muted">
            <Bit mood="resting" size={40} /> Nothing is scheduled today. Rest is part of the plan.
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {due.map((h) => (
              <HabitRow
                key={h.id}
                habit={h}
                ctx={ctx}
                date={today}
                hasEntries={state.entries.some((e) => e.habitId === h.id && e.date === today)}
                onAddDetails={h.track === "coding" ? undefined : (noteOnly) => setEntryTarget({ habit: h, date: today, noteOnly })}
                extra={
                  h.track === "coding" ? (
                    <Button variant="secondary" size="sm" className="h-10" onClick={() => setSessionOpen(true)} aria-label="Log a coding session">
                      <Timer size={15} aria-hidden="true" /> Session
                    </Button>
                  ) : undefined
                }
              />
            ))}
          </ul>
        )}
        {resting.length > 0 && (
          <details className="group mt-3">
            <summary className="cursor-pointer list-none text-sm font-medium text-muted hover:text-ink">
              <span className="group-open:hidden">Show {resting.length} not scheduled today</span>
              <span className="hidden group-open:inline">Hide rest-day habits</span>
            </summary>
            <p className="mb-2 mt-2 text-xs text-faint">Rest days never count against you. Logging one anyway is a bonus.</p>
            <ul className="flex flex-col gap-3">
              {resting.map((h) => (
                <HabitRow key={h.id} habit={h} ctx={ctx} date={today} />
              ))}
            </ul>
          </details>
        )}
      </section>

      </div>

      <aside aria-label="Your progress" className="flex flex-col gap-4">
        <section aria-labelledby="today-calendar" className="rounded-[var(--radius-md)] border border-line bg-surface p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="today-calendar" className="text-[0.9375rem] font-semibold text-ink">
              Bit Calendar
            </h2>
            <Link href="/progress" className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline">
              Progress <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <BitCalendar state={state} habits={state.habits} today={today} weekStartsOn={state.profile.weekStartsOn} weeks={12} cellSize={14} interactive={false} />
        </section>
        <section aria-label="Consistency" className="grid grid-cols-2 gap-4 rounded-[var(--radius-md)] border border-line bg-surface p-4">
          <Stat label="Streak" value={streak ? String(streak.current) : "—"} hint={streak?.unit === "week" ? "weeks in a row" : "planned days in a row"} pixel />
          <Stat label="Consistency" value={overall.ratio === null ? "—" : `${Math.round(overall.ratio * 100)}%`} hint="last 28 days" />
          <div className="col-span-2 border-t border-line pt-3">
            <Stat label="Total bits" value={String(new Set(effectiveCompletions(state).map((c) => `${c.habitId}|${c.date}`)).size)} hint="habit-days done" />
          </div>
        </section>
      </aside>
      </div>

      <SessionDialog open={sessionOpen} onClose={() => setSessionOpen(false)} state={state} today={today} />
      <EntryDialog target={entryTarget} onClose={() => setEntryTarget(null)} state={state} today={today} />
    </div>
  );
}

function Stat({ label, value, hint, pixel = false }: { label: string; value: string; hint: string; pixel?: boolean }) {
  return (
    <div className="flex flex-col">
      <p className="text-[0.8125rem] font-medium text-muted">{label}</p>
      <p className={pixel ? "font-pixel text-[1.75rem] leading-tight text-ink" : "text-[1.375rem] font-semibold leading-tight text-ink"}>{value}</p>
      <p className="text-[0.8125rem] text-faint">{hint}</p>
    </div>
  );
}

/** The single most useful next action. */
function NextBit({
  state,
  today,
  ctx,
  coding,
  onLogSession,
}: {
  state: AppState;
  today: LocalDate;
  ctx: ProgressContext;
  coding: Habit | undefined;
  onLogSession: () => void;
}) {
  const attempt = dailyAttempt(state, today);
  const codingLevel = coding ? levelOn(ctx.index, coding.id, today) : null;
  const recovering = coding ? streakInfo(coding, ctx).missedLast : false;

  if (!attempt?.completedAt) {
    const progress = attempt ? currentQuestionIndex(attempt) : 0;
    return (
      <section aria-label="Next up" className="relative overflow-hidden rounded-[var(--radius-md)] bg-panel p-5 text-panel-text sm:p-6">
        <PixelCorner />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-panel-accent">
                <Code size={14} aria-hidden="true" /> Daily {languageName(attempt?.language ?? state.profile.language)} challenge
              </span>
              <span className="inline-flex items-center gap-1 text-panel-muted">
                <Clock size={13} aria-hidden="true" /> about 4 min
              </span>
            </div>
            <h2 className="mt-2 text-xl font-semibold tracking-[-0.01em] text-panel-text sm:text-[1.375rem]">
              {recovering && !attempt ? "Ready to start again? One small bit is enough." : progress > 0 ? `Pick up where you left off: ${progress} of 5 done` : "Your smallest step today: 5 questions"}
            </h2>
            <p className="mt-1 text-sm text-panel-muted">Completes your coding minimum and earns up to {dailyChallengeXp(5)} XP.</p>
          </div>
          <ButtonLink href="/challenge?daily=1" variant="accent" size="lg" className="shrink-0">
            {progress > 0 ? "Resume" : "Start challenge"} <ArrowRight size={18} aria-hidden="true" />
          </ButtonLink>
        </div>
      </section>
    );
  }

  const score = attemptScore(attempt);
  const fullMinutes = coding?.fullGoal?.amount;
  if (coding && codingLevel !== "full" && fullMinutes) {
    return (
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Pill tone="accent">Minimum done ✓ {score.correct}/{score.total} correct</Pill>
            <h2 className="mt-2 text-lg font-semibold text-ink">Got more in you? Go for the full goal.</h2>
            <p className="mt-1 text-sm text-muted">Log {fullMinutes} minutes of coding (a project, a tutorial, interview prep) to fill today&apos;s bit.</p>
          </div>
          <div className="flex gap-2">
            <ButtonLink href="/focus" variant="secondary">
              Start timer
            </ButtonLink>
            <Button onClick={onLogSession}>
              <Timer size={16} aria-hidden="true" /> Log session
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <Pill tone="accent">Today&apos;s coding is done</Pill>
      <h2 className="mt-2 text-lg font-semibold text-ink">You showed up. That&apos;s the whole game.</h2>
      <p className="mt-1 text-sm text-muted">Daily challenge: {score.correct}/{score.total} correct. Tomorrow&apos;s set will include anything you missed.</p>
    </Card>
  );
}

function PixelCorner() {
  const cells = [
    [3, 0], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3],
  ];
  return (
    <svg className="pointer-events-none absolute -right-1 -top-1 text-accent-fill opacity-30" width="64" height="64" viewBox="0 0 40 40" aria-hidden="true">
      {cells.map(([x, y]) => (
        <rect key={`${x}${y}`} x={x * 10} y={y * 10} width="8" height="8" rx="2" fill="currentColor" />
      ))}
    </svg>
  );
}
