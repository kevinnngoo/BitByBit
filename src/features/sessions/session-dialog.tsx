"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, inputClass } from "@/components/ui/primitives";
import { LANGUAGE_LIST, type LanguageId } from "@/content/languages";
import { inCreditWindow } from "@/domain/credit";
import { addSession, codingHabit, deleteSession, EARLIEST_LOG_DATE, updateSession, type SessionDraft } from "@/domain/state";
import { SESSION_ACTIVITY_TYPES, type AppState, type CodingSession, type SessionActivity } from "@/domain/types";
import type { LocalDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { dispatch } from "@/store/app-store";

export const ACTIVITY_LABELS: Record<SessionActivity, string> = {
  tutorial: "Tutorial or course",
  exercise: "Practice exercise",
  project: "Personal project",
  interview: "Interview prep",
  debugging: "Debugging",
  docs: "Reading docs",
  review: "Code review",
};

const DURATIONS = [15, 30, 45, 60, 90];

export function SessionDialog({
  open,
  onClose,
  state,
  today,
  session,
  date,
}: {
  open: boolean;
  onClose: () => void;
  state: AppState;
  today: LocalDate;
  /** Edit this session; otherwise log a new one. */
  session?: CodingSession;
  date?: LocalDate;
}) {
  const threshold = codingHabit(state)?.fullGoal?.amount ?? 45;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={session ? "Edit coding session" : "Log a coding session"}
      description={`Time spent coding outside BitByBit counts too. ${threshold} minutes in a day completes your full goal.`}
    >
      {open && <SessionForm key={session?.id ?? "new"} onClose={onClose} state={state} today={today} session={session} initialDate={date} threshold={threshold} />}
    </Dialog>
  );
}

function SessionForm({
  onClose,
  state,
  today,
  session,
  initialDate,
  threshold,
}: {
  onClose: () => void;
  state: AppState;
  today: LocalDate;
  session?: CodingSession;
  initialDate?: LocalDate;
  threshold: number;
}) {
  const habit = codingHabit(state);
  const loggedToday = state.sessions.filter((s) => s.date === today).reduce((n, s) => n + s.durationMinutes, 0);
  const [minutes, setMinutes] = useState(session?.durationMinutes ?? Math.max(15, threshold - loggedToday));
  const [activity, setActivity] = useState<SessionActivity>(session?.activity ?? "project");
  const [date, setDate] = useState<LocalDate>(session?.date ?? initialDate ?? today);
  const [language, setLanguage] = useState<LanguageId | "">(session?.language ?? state.profile.language ?? "");
  const [project, setProject] = useState(session?.project ?? "");
  const [notes, setNotes] = useState(session?.notes ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ids = { minutes: useId(), activity: useId(), date: useId(), language: useId(), project: useId(), notes: useId() };

  const validDate = date >= EARLIEST_LOG_DATE && date <= today;
  const valid = Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440 && validDate;
  const rewarded = habit ? inCreditWindow(habit, date, today) : false;

  function save() {
    if (!valid) return;
    const draft: SessionDraft = {
      date,
      durationMinutes: minutes,
      activity,
      language: language || undefined,
      project: project.trim() || undefined,
      notes: notes.trim() || undefined,
      counts: session?.counts ?? "minimum",
    };
    dispatch((s, ctx) => (session ? updateSession(s, session.id, draft, ctx) : addSession(s, draft, ctx)));
    onClose();
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <Field label="Duration (minutes)" htmlFor={ids.minutes}>
        <div className="flex flex-wrap gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setMinutes(d)}
              aria-pressed={minutes === d}
              className={cn(
                "h-9 rounded-lg border px-3 text-sm font-semibold",
                minutes === d ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface text-muted hover:text-ink",
              )}
            >
              {d}
            </button>
          ))}
          <input
            id={ids.minutes}
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            value={Number.isNaN(minutes) ? "" : minutes}
            onChange={(e) => setMinutes(e.target.valueAsNumber)}
            className={cn(inputClass, "h-9 w-24")}
            aria-label="Custom minutes"
          />
        </div>
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="What kind of session?" htmlFor={ids.activity}>
          <select id={ids.activity} className={inputClass} value={activity} onChange={(e) => setActivity(e.target.value as SessionActivity)}>
            {SESSION_ACTIVITY_TYPES.map((a) => (
              <option key={a} value={a}>
                {ACTIVITY_LABELS[a]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Language" htmlFor={ids.language}>
          <select id={ids.language} className={inputClass} value={language} onChange={(e) => setLanguage(e.target.value as LanguageId | "")}>
            <option value="">Other / mixed</option>
            {LANGUAGE_LIST.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="When?" htmlFor={ids.date}>
          <input id={ids.date} type="date" className={inputClass} value={date} min={EARLIEST_LOG_DATE} max={today} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      {!rewarded && validDate && <p className="-mt-2 text-sm text-muted">Recorded in your journal. Days more than a week ago don&apos;t count toward streaks or XP.</p>}

      <Field label="Project (optional)" htmlFor={ids.project}>
        <input id={ids.project} className={inputClass} value={project} maxLength={80} onChange={(e) => setProject(e.target.value)} placeholder="e.g. TradeOps" />
      </Field>
      <Field label="What did you work on? (optional)" htmlFor={ids.notes}>
        <textarea
          id={ids.notes}
          className={cn(inputClass, "h-20 resize-none py-2")}
          value={notes}
          maxLength={1000}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="One line is plenty."
        />
      </Field>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {session ? (
          confirmDelete ? (
            <Button
              variant="danger"
              className="mr-auto"
              onClick={() => {
                dispatch((s, ctx) => deleteSession(s, session.id, ctx));
                onClose();
              }}
            >
              Delete for good
            </Button>
          ) : (
            <Button variant="ghost" className="mr-auto text-danger" onClick={() => setConfirmDelete(true)}>
              Delete session
            </Button>
          )
        ) : (
          <Link href="/focus" onClick={onClose} className="mr-auto text-sm font-medium text-accent hover:underline">
            Or time it with Focus
          </Link>
        )}
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid}>
          Save session
        </Button>
      </div>
    </form>
  );
}
