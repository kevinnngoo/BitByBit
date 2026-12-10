"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, inputClass } from "@/components/ui/primitives";
import { inCreditWindow, suggestedCounts } from "@/domain/credit";
import { addEntry, deleteEntry, EARLIEST_LOG_DATE, updateEntry, type EntryDraft } from "@/domain/state";
import type { AppState, CreditLevel, Habit, HabitEntry } from "@/domain/types";
import { formatDate, type LocalDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { dispatch } from "@/store/app-store";

const WORKOUT_TYPES = ["Strength", "Cardio", "Run", "Walk", "Yoga", "Sport", "Other"];

export interface EntryDialogTarget {
  habit: Habit;
  /** Edit this entry; otherwise a new one. */
  entry?: HabitEntry;
  date?: LocalDate;
  /** "Add a note" after a quick log starts as a note that doesn't count toward the goal. */
  noteOnly?: boolean;
}

/** Add or edit a journal entry. Every field is optional; one is enough. */
export function EntryDialog({ target, onClose, state, today }: { target: EntryDialogTarget | null; onClose: () => void; state: AppState; today: LocalDate }) {
  return (
    <Dialog
      open={target !== null}
      onClose={onClose}
      title={target ? `${target.entry ? "Edit entry" : target.noteOnly ? "Add a note" : "Add details"} · ${target.habit.name}` : ""}
      description={target?.noteOnly ? "A few words about today. It won't change your goal for the day." : "Everything is optional. Fill in what's worth remembering."}
    >
      {target && <EntryForm key={target.entry?.id ?? `${target.habit.id}-${target.date ?? today}`} target={target} onClose={onClose} state={state} today={today} />}
    </Dialog>
  );
}

function EntryForm({ target, onClose, state, today }: { target: EntryDialogTarget; onClose: () => void; state: AppState; today: LocalDate }) {
  const { habit, entry } = target;
  const latestTitle = habit.category === "reading" && !entry ? latestBook(state, habit.id) : undefined;
  const [date, setDate] = useState<LocalDate>(entry?.date ?? target.date ?? today);
  const [title, setTitle] = useState(entry?.title ?? latestTitle ?? "");
  const [detail, setDetail] = useState(entry?.detail ?? "");
  const [quantity, setQuantity] = useState<string>(entry?.quantity?.toString() ?? "");
  const [minutes, setMinutes] = useState<string>(entry?.durationMinutes?.toString() ?? "");
  const [note, setNote] = useState(entry?.note ?? "");
  const [chosen, setChosen] = useState<CreditLevel | null>(entry?.counts ?? (target.noteOnly ? "none" : null));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const ids = { date: useId(), title: useId(), detail: useId(), quantity: useId(), minutes: useId(), note: useId(), counts: useId() };

  const num = (v: string) => (v.trim() === "" ? undefined : Number(v));
  const draftAmounts = { quantity: num(quantity), durationMinutes: num(minutes) };
  const others = state.entries.filter((e) => e.habitId === habit.id && e.date === date && e.id !== entry?.id);
  const counts: CreditLevel = chosen ?? suggestedCounts(habit, others, draftAmounts);
  const invalidNumber =
    (draftAmounts.quantity !== undefined && (!Number.isFinite(draftAmounts.quantity) || draftAmounts.quantity <= 0 || draftAmounts.quantity > 100_000)) ||
    (draftAmounts.durationMinutes !== undefined && (!Number.isFinite(draftAmounts.durationMinutes) || draftAmounts.durationMinutes < 1 || draftAmounts.durationMinutes > 1440));
  const empty = !title.trim() && !detail.trim() && !note.trim() && draftAmounts.quantity === undefined && draftAmounts.durationMinutes === undefined;
  const validDate = date >= EARLIEST_LOG_DATE && date <= today;
  const rewarded = inCreditWindow(habit, date, today);

  const unit = habit.category === "reading" ? "pages" : habit.unit;
  const showQuantity = habit.category === "reading" || (habit.category === "custom" && !!habit.unit);
  const showMinutes = habit.category !== "reading";

  function save() {
    if (empty || invalidNumber || !validDate) return;
    const draft: EntryDraft = { habitId: habit.id, date, title, detail, note, counts, ...draftAmounts };
    dispatch((s, ctx) => (entry ? updateEntry(s, entry.id, draft, ctx) : addEntry(s, draft, ctx)));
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
      {habit.category === "reading" && (
        <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
          <Field label="Book" htmlFor={ids.title}>
            <input id={ids.title} className={inputClass} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="What are you reading?" />
          </Field>
          <Field label="Chapter" htmlFor={ids.detail}>
            <input id={ids.detail} className={inputClass} value={detail} maxLength={80} onChange={(e) => setDetail(e.target.value)} placeholder="Ch. 3" />
          </Field>
        </div>
      )}

      {habit.category === "fitness" && (
        <Field label="Workout" htmlFor={ids.title}>
          <div className="flex flex-wrap gap-2">
            {WORKOUT_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={title === t}
                onClick={() => setTitle(title === t ? "" : t)}
                className={cn(
                  "h-9 rounded-lg border px-3 text-sm font-semibold",
                  title === t ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface text-muted hover:text-ink",
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            id={ids.title}
            className={cn(inputClass, "mt-2")}
            value={WORKOUT_TYPES.includes(title) ? "" : title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Or name it: leg day, 5k…"
            aria-label="Workout name"
          />
        </Field>
      )}

      {habit.category === "custom" && (
        <Field label="What did you do? (optional)" htmlFor={ids.title}>
          <input id={ids.title} className={inputClass} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        </Field>
      )}

      <div className="grid grid-cols-2 gap-4">
        {showQuantity && (
          <Field label={unit ? `${unit[0].toUpperCase()}${unit.slice(1)}` : "Amount"} htmlFor={ids.quantity}>
            <input id={ids.quantity} type="number" inputMode="decimal" min={0} max={100000} step="any" className={inputClass} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </Field>
        )}
        {showMinutes && (
          <Field label="Minutes" htmlFor={ids.minutes}>
            <input id={ids.minutes} type="number" inputMode="numeric" min={1} max={1440} className={inputClass} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </Field>
        )}
        <Field label="Date" htmlFor={ids.date}>
          <input id={ids.date} type="date" className={inputClass} value={date} min={EARLIEST_LOG_DATE} max={today} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>

      <Field label={habit.category === "reading" ? "Takeaways" : "Notes"} htmlFor={ids.note}>
        <textarea
          id={ids.note}
          className={cn(inputClass, "h-24 resize-none py-2")}
          value={note}
          maxLength={1000}
          onChange={(e) => setNote(e.target.value)}
          placeholder={habit.category === "reading" ? "Something worth remembering?" : "How did it go?"}
        />
      </Field>

      <fieldset>
        <legend id={ids.counts} className="mb-1.5 text-sm font-medium text-ink">
          Counts as
        </legend>
        <div role="radiogroup" aria-labelledby={ids.counts} className="inline-flex overflow-hidden rounded-lg border border-line">
          {(
            [
              ["minimum", "Min"],
              ...(habit.fullGoal ? ([["full", "Full"]] as const) : []),
              ["none", "Just a note"],
            ] as const
          ).map(([value, label], i) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={counts === value}
              onClick={() => setChosen(value)}
              className={cn(
                "h-9 px-3 text-sm font-semibold",
                i > 0 && "border-l border-line",
                counts === value ? "bg-accent-fill text-accent-ink" : "bg-surface text-muted hover:bg-surface-2 hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {!rewarded && validDate && (
          <p className="mt-2 text-sm text-muted">
            {date < habit.createdOn
              ? "Recorded in your journal. Days before you started this habit don't count toward streaks or XP."
              : "Recorded in your journal. Days more than a week ago don't count toward streaks or XP."}
          </p>
        )}
      </fieldset>

      {invalidNumber && <p className="text-sm text-danger">Amounts need to be positive numbers (minutes up to 1440).</p>}
      {!validDate && <p className="text-sm text-danger">Pick a date up to today.</p>}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        {entry &&
          (confirmDelete ? (
            <Button
              variant="danger"
              className="mr-auto"
              onClick={() => {
                dispatch((s, ctx) => deleteEntry(s, entry.id, ctx));
                onClose();
              }}
            >
              Delete for good
            </Button>
          ) : (
            <Button variant="ghost" className="mr-auto text-danger" onClick={() => setConfirmDelete(true)}>
              Delete entry
            </Button>
          ))}
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={empty || invalidNumber || !validDate}>
          Save entry
        </Button>
      </div>
      {entry && <p className="-mt-2 text-right text-xs text-faint">Logged {formatDate(entry.date, { weekday: "short", month: "short", day: "numeric" })}</p>}
    </form>
  );
}

function latestBook(state: AppState, habitId: string): string | undefined {
  return state.entries
    .filter((e) => e.habitId === habitId && e.title)
    .sort((a, b) => (a.date + a.createdAt < b.date + b.createdAt ? 1 : -1))[0]?.title;
}
