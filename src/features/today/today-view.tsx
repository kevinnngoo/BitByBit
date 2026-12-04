"use client";

import { languageName } from "@/content/languages";
import { ArrowRight, Clock, Code, Moon, Timer } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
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
  const ctx: ProgressContext = useMemo(
    () => ({ index: indexCompletions(state.completions), today, weekStartsOn: state.profile.weekStartsOn }),
    [state.completions, today, state.profile.weekStartsOn],
  );

  const active = state.habits.filter((h) => !h.archived);
  const due = active.filter((h) => isDueOn(h, today, ctx) || dayStatus(h, today, ctx).level);
  const resting = active.filter((h) => !due.includes(h) && h.createdOn <= today);
  const coding = codingHabit(state);
  const overall = combinedConsistency(active.map((h) => consistency(h, ctx)));
  const doneToday = active.filter((h) => levelOn(ctx.index, h.id, today)).length;

  return (
    <div className="flex flex-col gap-6">
      <header className="animate-rise-in">
        <p className="text-sm font-medium text-muted">
          {greeting(hour)}
          {state.profile.displayName ? `, ${state.profile.displayName}` : ""}.
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-[1.7rem]">Become better, bit by bit.</h1>
        {coding?.identity && <p className="mt-1.5 text-[0.95rem] text-muted">{coding.identity}</p>}
      </header>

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
            <Moon size={18} aria-hidden="true" /> Nothing is scheduled today. Rest is part of the plan.
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {due.map((h) => (
              <HabitRow
                key={h.id}
                habit={h}
                ctx={ctx}
                date={today}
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

      <section aria-labelledby="today-calendar">
        <SectionTitle
          id="today-calendar"
          action={
            <Link href="/progress" className="inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
              Progress <ArrowRight size={14} aria-hidden="true" />
            </Link>
          }
        >
          Your bits
        </SectionTitle>
        <Card>
          <div className="mb-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <Stat label="Last 28 days" value={overall.ratio === null ? "—" : `${Math.round(overall.ratio * 100)}%`} hint="consistency" />
            <Stat label="Total bits" value={String(state.completions.length ? new Set(state.completions.map((c) => `${c.habitId}|${c.date}`)).size : 0)} hint="habit-days done" />
          </div>
          <BitCalendar state={state} habits={state.habits} today={today} weekStartsOn={state.profile.weekStartsOn} weeks={20} cellSize={14} interactive={false} />
        </Card>
      </section>

      <SessionDialog open={sessionOpen} onClose={() => setSessionOpen(false)} state={state} today={today} />
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="font-display text-xl font-bold text-ink">
        {value} <span className="text-xs font-medium text-faint">{hint}</span>
      </p>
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
      <Card className="relative overflow-hidden border-accent/30 bg-accent-soft/40">
        <PixelCorner />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Pill tone="accent">
                <Code size={12} aria-hidden="true" /> Daily {languageName(attempt?.language ?? state.profile.language)} challenge
              </Pill>
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <Clock size={12} aria-hidden="true" /> about 4 min
              </span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-ink">
              {recovering && !attempt ? "Ready to start again? One small bit is enough." : progress > 0 ? `Pick up where you left off: ${progress} of 5 done` : "Your smallest step today: 5 questions"}
            </h2>
            <p className="mt-1 text-sm text-muted">Completes your coding minimum and earns up to {dailyChallengeXp(5)} XP.</p>
          </div>
          <ButtonLink href="/challenge?daily=1" size="lg" className="shrink-0">
            {progress > 0 ? "Resume" : "Start challenge"} <ArrowRight size={18} aria-hidden="true" />
          </ButtonLink>
        </div>
      </Card>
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
            <h2 className="mt-2 font-display text-lg font-bold tracking-tight text-ink">Got more in you? Go for the full goal.</h2>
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
      <h2 className="mt-2 font-display text-lg font-bold tracking-tight text-ink">You showed up. That&apos;s the whole game.</h2>
      <p className="mt-1 text-sm text-muted">Daily challenge: {score.correct}/{score.total} correct. Tomorrow&apos;s set will include anything you missed.</p>
    </Card>
  );
}

function PixelCorner() {
  const cells = [
    [3, 0], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3],
  ];
  return (
    <svg className="pointer-events-none absolute -right-1 -top-1 text-accent-fill opacity-25" width="64" height="64" viewBox="0 0 40 40" aria-hidden="true">
      {cells.map(([x, y]) => (
        <rect key={`${x}${y}`} x={x * 10} y={y * 10} width="8" height="8" rx="2" fill="currentColor" />
      ))}
    </svg>
  );
}
