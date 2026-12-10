"use client";

import { ArrowLeft, Flame, NotebookPen, Timer } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HabitIcon } from "@/components/habit-icon";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, Pill, SectionTitle } from "@/components/ui/primitives";
import { languageName } from "@/content/languages";
import { habitStats, journalDays, programmingSummary, type JournalDay, type StatRange } from "@/domain/habit-stats";
import { currentSchedule, describeSchedule } from "@/domain/schedule";
import type { AppState, CodingSession, Habit, HabitEntry } from "@/domain/types";
import { formatDate, type LocalDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { useStore, useToday } from "@/store/app-store";
import { BitCalendar } from "../calendar/bit-calendar";
import { EntryDialog, type EntryDialogTarget } from "../journal/entry-dialog";
import { ACTIVITY_LABELS, SessionDialog } from "../sessions/session-dialog";

const RANGES: { value: StatRange; label: string }[] = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 365, label: "Year" },
  { value: "all", label: "All time" },
];

export function HabitView() {
  const snap = useStore();
  const state = snap.status === "ready" ? snap.state : null;
  const clock = useToday(state);
  const id = useSearchParams().get("id");
  if (!state || !clock) return null;
  const habit = state.habits.find((h) => h.id === id);
  if (!habit) return <NotFound />;
  return <HabitPage key={habit.id} state={state} habit={habit} today={clock.today} />;
}

function NotFound() {
  return (
    <Card className="flex flex-col items-start gap-3">
      <h1 className="text-xl font-semibold text-ink">This habit isn&apos;t here</h1>
      <p className="text-muted">It may have been deleted on another device, or the link is incomplete.</p>
      <ButtonLink href="/today" variant="secondary">
        Back to Today
      </ButtonLink>
    </Card>
  );
}

function HabitPage({ state, habit, today }: { state: AppState; habit: Habit; today: LocalDate }) {
  const [range, setRange] = useState<StatRange>(30);
  const [entryTarget, setEntryTarget] = useState<EntryDialogTarget | null>(null);
  const [shownDays, setShownDays] = useState(30);
  const [sessionEdit, setSessionEdit] = useState<{ session?: CodingSession } | null>(null);
  const coding = habit.track === "coding";
  const weekStartsOn = state.profile.weekStartsOn;

  const stats = useMemo(() => habitStats(state, habit, range, today, weekStartsOn), [state, habit, range, today, weekStartsOn]);
  const days = useMemo(() => journalDays(state, habit, today), [state, habit, today]);
  const summary = useMemo(() => (coding ? programmingSummary(state, range, today) : null), [coding, state, range, today]);

  const addNew = () => (coding ? setSessionEdit({}) : setEntryTarget({ habit, date: today }));
  const calendarWeeks = range === 7 || range === 30 ? 13 : range === 90 ? 14 : 53;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/today" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={15} aria-hidden="true" /> Today
      </Link>

      <header className="flex flex-wrap items-start gap-4">
        <HabitIcon icon={habit.icon} color={habit.color} />
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-[-0.01em] text-ink">
            {habit.name}
            {habit.archived && <Pill>Archived</Pill>}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {describeSchedule(currentSchedule(habit))} · Min: {habit.minimumGoal.label}
            {habit.fullGoal && <> · Full: {habit.fullGoal.label}</>}
          </p>
          {habit.identity && <p className="mt-1 text-[0.9375rem] text-muted">{habit.identity}</p>}
        </div>
        {!habit.archived && (
          <Button onClick={addNew}>
            {coding ? <Timer size={16} aria-hidden="true" /> : <NotebookPen size={16} aria-hidden="true" />}
            {coding ? "Log session" : "Add entry"}
          </Button>
        )}
      </header>

      <div role="radiogroup" aria-label="Time range" className="flex w-fit flex-wrap overflow-hidden rounded-lg border border-line">
        {RANGES.map((r, i) => (
          <button
            key={r.label}
            type="button"
            role="radio"
            aria-checked={range === r.value}
            onClick={() => setRange(r.value)}
            className={cn(
              "h-9 px-3 text-sm font-semibold",
              i > 0 && "border-l border-line",
              range === r.value ? "bg-ink text-bg" : "bg-surface text-muted hover:bg-surface-2 hover:text-ink",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      <Card>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          <Stat label="Days logged" value={String(stats.daysLogged)} />
          {stats.total ? (
            <Stat label={cap(stats.total.unit)} value={fmt(stats.total.value)} />
          ) : (
            <Stat label="Minutes" value={fmt(coding && summary ? summary.minutes : stats.minutes)} />
          )}
          <Stat label="Consistency" value={stats.consistency.ratio === null ? "–" : `${Math.round(stats.consistency.ratio * 100)}%`} />
          <Stat
            label="Streak"
            value={`${stats.currentStreak}`}
            hint={`Best ${stats.bestStreak} ${stats.streakUnit}${stats.bestStreak === 1 ? "" : "s"}`}
            icon={stats.currentStreak > 0 ? <Flame size={15} className="text-xp" aria-hidden="true" /> : undefined}
          />
        </dl>
        <Bars buckets={stats.buckets} unit={stats.total?.unit ?? "minutes"} range={range} />
        {stats.latestTitle && habit.category === "reading" && (
          <p className="mt-4 text-sm text-muted">
            Currently reading <span className="font-medium text-ink">{stats.latestTitle}</span>
          </p>
        )}
      </Card>

      {summary && (
        <Card>
          <SectionTitle>Programming in this range</SectionTitle>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Stat label="Coding sessions" value={String(summary.sessions)} />
            <Stat label="Daily challenges" value={String(summary.challenges)} />
            <Stat label="Questions answered" value={String(summary.questions)} hint={summary.accuracy === null ? undefined : `${Math.round(summary.accuracy * 100)}% correct`} />
            <Stat label="Practice rounds" value={String(summary.practice)} />
          </dl>
          {(summary.projects.length > 0 || Object.keys(summary.minutesByLanguage).length > 0) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {summary.projects.map((p) => (
                <Pill key={p}>{p}</Pill>
              ))}
              {Object.entries(summary.minutesByLanguage).map(([lang, mins]) => (
                <Pill key={lang} tone="accent">
                  {languageName(lang as never)} · {fmt(mins!)} min
                </Pill>
              ))}
            </div>
          )}
          <Link href="/map" className="mt-4 inline-block text-sm font-medium text-accent hover:underline">
            See topic mastery on your skill map
          </Link>
        </Card>
      )}

      <Card>
        <SectionTitle>Calendar</SectionTitle>
        <ScrollToEnd>
          <BitCalendar state={state} habits={[habit]} today={today} weekStartsOn={weekStartsOn} weeks={calendarWeeks} interactive={false} />
        </ScrollToEnd>
      </Card>

      <section aria-labelledby="journal-title" className="flex flex-col gap-3">
        <h2 id="journal-title" className="text-[0.9375rem] font-semibold text-ink">
          Journal
        </h2>
        {days.length === 0 ? (
          <Card className="text-sm text-muted">
            Nothing here yet. {coding ? "Log a coding session" : "Add an entry"} to start your journal: a few words is plenty.
          </Card>
        ) : (
          <ol className="flex flex-col gap-3">
            {days.slice(0, shownDays).map((d) => (
              <JournalDayCard
                key={d.date}
                day={d}
                today={today}
                coding={coding}
                unit={habit.category === "reading" ? "pages" : habit.unit}
                onEdit={(r) => (coding ? setSessionEdit({ session: r as CodingSession }) : setEntryTarget({ habit, entry: r as HabitEntry }))}
              />
            ))}
          </ol>
        )}
        {days.length > shownDays && (
          <Button variant="secondary" className="self-center" onClick={() => setShownDays((n) => n + 60)}>
            Show older days
          </Button>
        )}
      </section>

      <EntryDialog target={entryTarget} onClose={() => setEntryTarget(null)} state={state} today={today} />
      <SessionDialog open={sessionEdit !== null} onClose={() => setSessionEdit(null)} state={state} today={today} session={sessionEdit?.session} />
    </div>
  );
}

function JournalDayCard({ day, today, coding, unit, onEdit }: { day: JournalDay; today: LocalDate; coding: boolean; unit?: string; onEdit: (r: HabitEntry | CodingSession) => void }) {
  const label = day.date === today ? "Today" : formatDate(day.date, { weekday: "short", month: "short", day: "numeric", year: day.date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" });
  return (
    <li className="rounded-[var(--radius-md)] border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-ink">{label}</h3>
        {day.level ? <Pill tone="accent">{day.level === "full" ? "Full" : "Min"}</Pill> : <span className="text-xs text-faint">Journal only</span>}
      </div>
      {day.challenge && (
        <p className="mt-2 text-sm text-muted">
          Daily challenge in {languageName(day.challenge.language)}: {day.challenge.correct} of {day.challenge.total} right
          {day.challenge.topics.length > 0 && <> · {day.challenge.topics.slice(0, 3).join(", ")}</>}
        </p>
      )}
      {day.records.length === 0 && !day.challenge && <p className="mt-2 text-sm text-faint">Logged from Today</p>}
      {day.records.length > 0 && (
        <ul className="mt-2 flex flex-col divide-y divide-line">
          {day.records.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => onEdit(r)} className="flex w-full flex-col items-start gap-0.5 py-2 text-left hover:text-ink" aria-label={`Edit ${coding ? "session" : "entry"}: ${summaryLine(r, unit)}`}>
                <span className="text-sm font-medium text-ink">{summaryLine(r, unit)}</span>
                {noteOf(r) && <span className="line-clamp-3 whitespace-pre-line text-sm text-muted">{noteOf(r)}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function summaryLine(r: HabitEntry | CodingSession, unit?: string): string {
  if ("activity" in r) {
    return [`${r.durationMinutes} min`, ACTIVITY_LABELS[r.activity], r.language && languageName(r.language), r.project].filter(Boolean).join(" · ");
  }
  const parts = [r.title, r.detail, r.quantity !== undefined && `${fmt(r.quantity)}${unit ? ` ${unit}` : ""}`, r.durationMinutes && `${r.durationMinutes} min`].filter(Boolean);
  return parts.length ? parts.join(" · ") : r.counts === "none" ? "Note" : "Entry";
}

function noteOf(r: HabitEntry | CodingSession): string | undefined {
  return "activity" in r ? r.notes : r.note;
}

function Bars({ buckets, unit, range }: { buckets: { label: string; value: number }[]; unit: string; range: StatRange }) {
  const max = Math.max(...buckets.map((b) => b.value), 0);
  if (max === 0) return null;
  const per = range === 7 || range === 30 ? "day" : range === "all" ? "month" : "week";
  return (
    <figure className="mt-5">
      <div className="flex h-24 items-end gap-[2px]" role="img" aria-label={`${cap(unit)} per ${per}, highest ${fmt(max)}`}>
        {buckets.map((b) => (
          <div
            key={b.label}
            title={`${b.label}: ${fmt(b.value)} ${unit}`}
            className={cn("min-w-[2px] max-w-6 flex-1 rounded-t-[2px]", b.value > 0 ? "bg-accent-fill" : "bg-surface-2")}
            style={{ height: `${b.value > 0 ? Math.max(6, (b.value / max) * 100) : 4}%` }}
          />
        ))}
      </div>
      <figcaption className="mt-1.5 text-xs text-faint">
        {cap(unit)} per {per}
      </figcaption>
    </figure>
  );
}

function Stat({ label, value, hint, icon }: { label: string; value: string; hint?: string; icon?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[0.8125rem] font-medium text-muted">{label}</dt>
      <dd className="flex items-center gap-1.5 font-pixel text-[1.75rem] leading-tight text-ink">
        {icon}
        {value}
      </dd>
      {hint && <dd className="text-[0.8125rem] text-faint">{hint}</dd>}
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(1));

/** Wide calendars open on the most recent weeks. */
function ScrollToEnd({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelectorAll<HTMLElement>(".overflow-x-auto").forEach((el) => {
      el.scrollLeft = el.scrollWidth;
    });
  });
  return (
    <div ref={ref}>
      {children}
    </div>
  );
}
