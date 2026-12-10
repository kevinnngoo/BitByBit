"use client";

import { Flame, Info, Lock } from "lucide-react";
import { effectiveCompletions } from "@/domain/credit";
import { QUESTIONS } from "@/content/bank";
import { computeAchievements, weeklyRecap, type Achievement } from "@/domain/achievements";
import { useMemo, useState } from "react";
import { HabitIcon } from "@/components/habit-icon";
import { Card, Pill, SectionTitle } from "@/components/ui/primitives";
import { attemptScore } from "@/domain/challenge";
import { indexCompletions } from "@/domain/completions";
import { consistency, streakInfo, type ProgressContext } from "@/domain/progress";
import { describeSchedule, currentSchedule } from "@/domain/schedule";
import type { AppState } from "@/domain/types";
import { computeXp, levelInfo, XP_RULES } from "@/domain/xp";
import { formatDate, type LocalDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { dispatch, useStore, useToday } from "@/store/app-store";
import { deleteSession } from "@/domain/state";
import { BitCalendar, CalendarLegend } from "../calendar/bit-calendar";
import { buildCalendar, type CalendarDay } from "../calendar/calendar-data";
import { ACTIVITY_LABELS } from "../sessions/session-dialog";
import { InsightsCard } from "./insights-card";

export function ProgressView() {
  const snap = useStore();
  const state = snap.status === "ready" ? snap.state : null;
  const clock = useToday(state);
  if (!state || !clock) return null;
  return <Progress state={state} today={clock.today} />;
}

function Progress({ state, today }: { state: AppState; today: LocalDate }) {
  const [filter, setFilter] = useState<string>("all");
  const [selected, setSelected] = useState<LocalDate>(today);
  const ctx: ProgressContext = useMemo(
    () => ({ index: indexCompletions(effectiveCompletions(state)), today, weekStartsOn: state.profile.weekStartsOn }),
    [state, today],
  );
  const habits = state.habits;
  const shown = filter === "all" ? habits : habits.filter((h) => h.id === filter);
  const xp = computeXp(state);
  const lvl = levelInfo(xp.total);

  const selectedDay: CalendarDay | undefined = useMemo(
    () =>
      buildCalendar({ state, habits: shown, today, weekStartsOn: state.profile.weekStartsOn, weeks: 27 })
        .flatMap((w) => w.days)
        .find((d) => d.date === selected),
    [state, shown, today, selected],
  );

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Progress</h1>
        <p className="mt-1 text-muted">Every square is a day. Every bit is something you did.</p>
      </header>

      <Card>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter calendar by habit">
          {[{ id: "all", name: "All habits" }, ...habits.map((h) => ({ id: h.id, name: h.archived ? `${h.name} (archived)` : h.name }))].map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "rounded-full border px-3 py-1 text-sm font-medium",
                filter === f.id ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-ink",
              )}
            >
              {f.name}
            </button>
          ))}
        </div>
        <BitCalendar
          state={state}
          habits={shown}
          today={today}
          weekStartsOn={state.profile.weekStartsOn}
          weeks={27}
          cellSize={15}
          selected={selected}
          onSelect={(d) => setSelected(d.date)}
        />
        <div className="mt-4 flex flex-col gap-4 border-t border-line pt-4 sm:flex-row sm:items-start sm:justify-between">
          <CalendarLegend />
        </div>
        {selectedDay && <DayDetail day={selectedDay} state={state} />}
      </Card>

      <WeekRecapCard state={state} ctx={ctx} />

      <section aria-labelledby="habits-progress">
        <SectionTitle id="habits-progress">Habits</SectionTitle>
        <ul className="grid gap-3 sm:grid-cols-2">
          {habits
            .filter((h) => !h.archived)
            .map((h) => {
              const s = streakInfo(h, ctx);
              const c = consistency(h, ctx);
              return (
                <li key={h.id}>
                  <Card className="h-full">
                    <div className="flex items-center gap-3">
                      <HabitIcon icon={h.icon} color={h.color} />
                      <div className="min-w-0">
                        <h3 className="font-semibold">{h.name}</h3>
                        <p className="text-xs text-faint">{describeSchedule(currentSchedule(h))}</p>
                      </div>
                    </div>
                    <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                      <Metric label="Current streak" value={`${s.current}`} unit={s.unit === "week" ? "wk" : "d"} icon={s.current > 0} />
                      <Metric label="Best streak" value={`${s.longest}`} unit={s.unit === "week" ? "wk" : "d"} />
                      <Metric label="28-day consistency" value={c.ratio === null ? "—" : `${Math.round(c.ratio * 100)}%`} sub={c.opportunities ? `${c.credited}/${c.opportunities}` : "no data yet"} />
                    </dl>
                    {s.missedLast && <p className="mt-3 text-xs text-muted">Missed the last one. Never miss twice: one small action gets you back on track.</p>}
                  </Card>
                </li>
              );
            })}
        </ul>
      </section>

      <InsightsCard state={state} />

      <section aria-labelledby="achievements-title">
        <SectionTitle id="achievements-title">Achievements</SectionTitle>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {computeAchievements(state, ctx, QUESTIONS).map((a) => (
            <AchievementBadge key={a.id} a={a} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="xp-title">
        <SectionTitle id="xp-title">Experience</SectionTitle>
        <Card>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-muted">Level <span className="font-pixel text-lg text-ink">{lvl.level}</span></p>
              <p className="font-display text-3xl font-bold text-xp">{xp.total} XP</p>
            </div>
            <ul className="flex gap-6 text-sm">
              <li>
                <span className="block text-xs text-muted">Daily challenges</span>
                <span className="font-semibold">{xp.challenges}</span>
              </li>
              <li>
                <span className="block text-xs text-muted">Practice</span>
                <span className="font-semibold">{xp.practice}</span>
              </li>
              <li>
                <span className="block text-xs text-muted">Habits</span>
                <span className="font-semibold">{xp.habits}</span>
              </li>
            </ul>
          </div>
        </Card>
      </section>

      <details className="rounded-[var(--radius-lg)] border border-line bg-surface p-4 text-sm">
        <summary className="flex cursor-pointer items-center gap-2 font-semibold">
          <Info size={16} aria-hidden="true" /> How these numbers work
        </summary>
        <div className="mt-3 flex flex-col gap-2 text-muted">
          <p>
            <strong className="text-ink">Streaks</strong> count consecutive <em>scheduled</em> days you completed. Rest days are skipped, never broken. For
            &ldquo;N× a week&rdquo; habits, a streak counts consecutive weeks where you hit the target. Today never breaks a streak until it&apos;s over.
          </p>
          <p>
            <strong className="text-ink">Consistency</strong> = completed planned opportunities ÷ planned opportunities over the last 28 days. Extra sessions
            beyond a weekly target don&apos;t push it past 100%, and the current day or week only counts what you&apos;ve already done.
          </p>
          <p>
            <strong className="text-ink">XP</strong>: daily challenge {XP_RULES.dailyChallengeComplete} + {XP_RULES.perCorrectAnswer} per correct answer; habit minimum{" "}
            {XP_RULES.habitMinimum}, full {XP_RULES.habitFull}; practice {XP_RULES.practiceSession} (up to {XP_RULES.practiceSessionsPerDay} sessions a day). XP is
            calculated from what you did, so it can&apos;t be earned twice for the same thing.
          </p>
        </div>
      </details>
    </div>
  );
}

function Metric({ label, value, unit, sub, icon }: { label: string; value: string; unit?: string; sub?: string; icon?: boolean }) {
  return (
    <div className="rounded-lg bg-surface-2 px-2 py-2.5">
      <dt className="text-[0.68rem] font-medium leading-tight text-muted">{label}</dt>
      <dd className="mt-1 flex items-center justify-center gap-1 font-display text-lg font-bold text-ink">
        {icon && <Flame size={15} className="text-xp" aria-hidden="true" />}
        {value}
        {unit && <span className="text-xs font-medium text-faint">{unit}</span>}
      </dd>
      {sub && <dd className="text-[0.68rem] text-faint">{sub}</dd>}
    </div>
  );
}

function DayDetail({ day, state }: { day: CalendarDay; state: AppState }) {
  const sessions = state.sessions.filter((s) => s.date === day.date);
  const attempts = state.attempts.filter((a) => a.date === day.date && a.completedAt);
  return (
    <div className="mt-4 rounded-[var(--radius-md)] bg-surface-2 p-4" aria-live="polite">
      <h2 className="font-display font-semibold">{formatDate(day.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</h2>
      {day.entries.length === 0 && sessions.length === 0 && attempts.length === 0 ? (
        <p className="mt-1 text-sm text-muted">{day.missed.length ? `Missed: ${day.missed.join(", ")}.` : day.pending.length ? "Nothing logged yet today." : "No activity. A rest day."}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5 text-sm">
          {day.entries.map((e) => (
            <li key={e.habitId} className="flex items-center gap-2">
              <Pill tone={e.level === "full" ? "accent" : "neutral"}>{e.level === "full" ? "Full" : "Minimum"}</Pill>
              <span className="text-ink">{e.habitName}</span>
              {e.optional && <span className="text-xs text-faint">(bonus day)</span>}
            </li>
          ))}
          {attempts.map((a) => (
            <li key={a.id} className="text-muted">
              {a.kind === "daily" ? "Daily challenge" : a.kind === "review" ? "Mistake review" : "Practice"}: {attemptScore(a).correct}/{attemptScore(a).total} correct
            </li>
          ))}
          {sessions.map((s) => (
            <li key={s.id} className="flex items-start justify-between gap-3 text-muted">
              <span>
                {s.durationMinutes} min · {ACTIVITY_LABELS[s.activity]}
                {s.project ? ` · ${s.project}` : ""}
                {s.notes ? <span className="block text-xs text-faint">{s.notes}</span> : null}
              </span>
              <RemoveSession id={s.id} />
            </li>
          ))}
          {day.missed.length > 0 && <li className="text-xs text-faint">Missed: {day.missed.join(", ")}</li>}
        </ul>
      )}
    </div>
  );
}

function RemoveSession({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming)
    return (
      <button type="button" onClick={() => setConfirming(true)} className="shrink-0 text-xs font-medium text-faint hover:text-danger">
        Remove
      </button>
    );
  return (
    <span className="flex shrink-0 gap-2 text-xs">
      <button type="button" onClick={() => dispatch((s, ctx) => deleteSession(s, id, ctx))} className="font-semibold text-danger">
        Confirm remove
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="text-muted">
        Keep
      </button>
    </span>
  );
}

function WeekRecapCard({ state, ctx }: { state: AppState; ctx: ProgressContext }) {
  const { thisWeek, lastWeek } = weeklyRecap(state, ctx);
  if (thisWeek.planned === 0 && lastWeek.planned === 0) return null;
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="text-xs font-medium text-muted">This week</p>
        <p className="font-display text-xl font-bold">
          {thisWeek.done} <span className="text-sm font-medium text-faint">of {thisWeek.planned} planned</span>
        </p>
      </div>
      <div>
        <p className="text-xs font-medium text-muted">Last week</p>
        <p className="font-display text-xl font-bold">
          {lastWeek.done} <span className="text-sm font-medium text-faint">of {lastWeek.planned} planned</span>
        </p>
      </div>
      <p className="max-w-xs text-sm text-muted">
        {thisWeek.done >= thisWeek.planned && thisWeek.planned > 0
          ? "Everything planned this week is done. Anything more is a bonus."
          : lastWeek.planned > 0 && lastWeek.done >= lastWeek.planned
            ? "Last week you did everything you planned. Same plan, one bit at a time."
            : "Every planned bit you finish counts. The week isn't over."}
      </p>
    </Card>
  );
}

function AchievementBadge({ a }: { a: Achievement }) {
  return (
    <li
      className={cn(
        "flex h-full flex-col gap-2 rounded-[var(--radius-lg)] border p-3.5",
        a.earned ? "border-accent/40 bg-accent-soft/50" : "border-line bg-surface",
      )}
    >
      <div className="flex items-center justify-between">
        <AchievementGlyph earned={a.earned} />
        {!a.earned && <Lock size={13} className="text-faint" aria-hidden="true" />}
      </div>
      <div>
        <p className={cn("text-sm font-semibold", a.earned ? "text-ink" : "text-muted")}>
          {a.title}
          <span className="sr-only">{a.earned ? " (earned)" : " (not yet earned)"}</span>
        </p>
        <p className="mt-0.5 text-xs text-faint">{a.description}</p>
      </div>
      {!a.earned && a.progress && (
        <div className="mt-auto">
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
            <div className="h-full rounded-full bg-accent-fill" style={{ width: `${(a.progress.current / a.progress.target) * 100}%` }} />
          </div>
          <p className="mt-1 text-[0.68rem] text-faint">
            {a.progress.current}/{a.progress.target}
          </p>
        </div>
      )}
    </li>
  );
}

function AchievementGlyph({ earned }: { earned: boolean }) {
  const cells = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      {cells.map(([x, y]) => (
        <rect key={`${x}${y}`} x={x * 7.5} y={y * 7.5} width="6.5" height="6.5" rx="1.5" fill={earned ? "var(--accent-fill)" : "var(--surface-3)"} />
      ))}
    </svg>
  );
}
