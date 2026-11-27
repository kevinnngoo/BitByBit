"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, inputClass } from "@/components/ui/primitives";
import { addSession, BACKFILL_DAYS, codingHabit } from "@/domain/state";
import { SESSION_ACTIVITY_TYPES, type AppState, type SessionActivity } from "@/domain/types";
import { addDays, formatDate, type LocalDate } from "@/lib/dates";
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

export function SessionDialog({ open, onClose, state, today }: { open: boolean; onClose: () => void; state: AppState; today: LocalDate }) {
  const habit = codingHabit(state);
  const threshold = habit?.fullGoal?.amount ?? 45;
  const loggedToday = state.sessions.filter((s) => s.date === today).reduce((n, s) => n + s.durationMinutes, 0);

  const [minutes, setMinutes] = useState(Math.max(15, threshold - loggedToday));
  const [activity, setActivity] = useState<SessionActivity>("project");
  const [date, setDate] = useState<LocalDate>(today);
  const [project, setProject] = useState("");
  const [notes, setNotes] = useState("");
  const ids = { minutes: useId(), activity: useId(), date: useId(), project: useId(), notes: useId() };

  const dates = Array.from({ length: BACKFILL_DAYS + 1 }, (_, i) => addDays(today, -i));
  const valid = Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440;

  function save() {
    if (!valid) return;
    dispatch((s, ctx) =>
      addSession(
        s,
        {
          date,
          durationMinutes: minutes,
          activity,
          project: project.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        ctx,
      ),
    );
    setProject("");
    setNotes("");
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Log a coding session"
      description={`Time spent coding outside BitByBit counts too. ${threshold} minutes in a day completes your full goal.`}
    >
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

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What kind of session?" htmlFor={ids.activity}>
            <select id={ids.activity} className={inputClass} value={activity} onChange={(e) => setActivity(e.target.value as SessionActivity)}>
              {SESSION_ACTIVITY_TYPES.map((a) => (
                <option key={a} value={a}>
                  {ACTIVITY_LABELS[a]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="When?" htmlFor={ids.date}>
            <select id={ids.date} className={inputClass} value={date} onChange={(e) => setDate(e.target.value)}>
              {dates.map((d, i) => (
                <option key={d} value={d}>
                  {i === 0 ? "Today" : i === 1 ? "Yesterday" : formatDate(d, { weekday: "short", month: "short", day: "numeric" })}
                </option>
              ))}
            </select>
          </Field>
        </div>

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

        <div className="flex items-center justify-end gap-2 pt-1">
          <Link href="/focus" onClick={onClose} className="mr-auto text-sm font-medium text-accent hover:underline">
            Or time it with Focus
          </Link>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid}>
            Save session
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
