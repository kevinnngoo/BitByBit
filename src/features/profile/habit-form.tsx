"use client";

import { useId, useState } from "react";
import { HABIT_COLOR_CLASSES, HABIT_ICON_COMPONENTS } from "@/components/habit-icon";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, inputClass } from "@/components/ui/primitives";
import { currentSchedule } from "@/domain/schedule";
import type { HabitDraft } from "@/domain/state";
import { HABIT_COLORS, HABIT_ICONS, type Habit, type HabitCategory, type Schedule } from "@/domain/types";
import type { Weekday } from "@/lib/dates";
import { cn } from "@/lib/cn";

const DAY_ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function HabitFormDialog({
  open,
  onClose,
  habit,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  habit?: Habit;
  onSave: (draft: HabitDraft) => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={habit ? `Edit ${habit.name}` : "New habit"}
      description={habit ? "Schedule changes apply from today. Past days keep their original schedule." : "Keep the minimum tiny. It's what you'll do on hard days."}
    >
      {open && <HabitForm key={habit?.id ?? "new"} habit={habit} onCancel={onClose} onSave={onSave} />}
    </Dialog>
  );
}

function HabitForm({ habit, onCancel, onSave }: { habit?: Habit; onCancel: () => void; onSave: (draft: HabitDraft) => void }) {
  const initial = habit ? currentSchedule(habit) : ({ kind: "daily" } as Schedule);
  const [name, setName] = useState(habit?.name ?? "");
  const [identity, setIdentity] = useState(habit?.identity ?? "");
  const [category, setCategory] = useState<HabitCategory>(habit?.category ?? "custom");
  const [icon, setIcon] = useState(habit?.icon ?? "sparkles");
  const [color, setColor] = useState(habit?.color ?? "blue");
  const [kind, setKind] = useState<Schedule["kind"]>(initial.kind);
  const [days, setDays] = useState<Weekday[]>(initial.kind === "weekdays" ? initial.days : [1, 3, 5]);
  const [times, setTimes] = useState(initial.kind === "weeklyTarget" ? initial.timesPerWeek : 3);
  const [minLabel, setMinLabel] = useState(habit?.minimumGoal.label ?? "");
  const [fullLabel, setFullLabel] = useState(habit?.fullGoal?.label ?? "");
  const [fullAmount, setFullAmount] = useState<number | undefined>(habit?.fullGoal?.amount);
  const id = { name: useId(), identity: useId(), min: useId(), full: useId(), cat: useId(), amount: useId() };
  const isCoding = habit?.track === "coding";

  const schedule: Schedule = kind === "daily" ? { kind } : kind === "weekdays" ? { kind, days } : { kind, timesPerWeek: times };
  const valid = name.trim().length > 0 && minLabel.trim().length > 0 && (kind !== "weekdays" || days.length > 0);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSave({
          name: name.trim(),
          identity: identity.trim() || undefined,
          category,
          icon,
          color,
          schedule,
          minimumGoal: { ...habit?.minimumGoal, label: minLabel.trim() },
          fullGoal: fullLabel.trim() ? { label: fullLabel.trim(), ...(fullAmount ? { amount: fullAmount } : {}) } : undefined,
          unit: habit?.unit,
          description: habit?.description,
          notes: habit?.notes,
        });
      }}
    >
      <Field label="Name" htmlFor={id.name}>
        <input id={id.name} className={inputClass} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} required placeholder="e.g. Clean for 10 minutes" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Minimum goal" htmlFor={id.min} hint="Your hard-day version.">
          <input id={id.min} className={inputClass} value={minLabel} maxLength={120} onChange={(e) => setMinLabel(e.target.value)} required placeholder="e.g. Tidy one surface" />
        </Field>
        <Field label="Full goal (optional)" htmlFor={id.full} hint="What a normal day looks like.">
          <input id={id.full} className={inputClass} value={fullLabel} maxLength={120} onChange={(e) => setFullLabel(e.target.value)} placeholder="e.g. Clean the kitchen" />
        </Field>
      </div>
      {isCoding && (
        <Field label="Full goal minutes" htmlFor={id.amount} hint="Logged coding sessions that add up to this complete your full goal.">
          <input
            id={id.amount}
            type="number"
            min={5}
            max={600}
            className={cn(inputClass, "w-28")}
            value={fullAmount ?? ""}
            onChange={(e) => setFullAmount(Number.isNaN(e.target.valueAsNumber) ? undefined : e.target.valueAsNumber)}
          />
        </Field>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold">Schedule</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["daily", "Every day"],
              ["weekdays", "Specific days"],
              ["weeklyTarget", "Times per week"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn("h-9 rounded-lg border px-3 text-sm font-semibold", kind === k ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-ink")}
            >
              {label}
            </button>
          ))}
        </div>
        {kind === "weekdays" && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Days">
            {DAY_ORDER.map((d) => {
              const on = days.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                  className={cn("h-9 w-12 rounded-lg border text-sm font-semibold", on ? "border-accent bg-accent-fill text-accent-ink" : "border-line text-muted")}
                >
                  {DAY_LABELS[d]}
                </button>
              );
            })}
          </div>
        )}
        {kind === "weeklyTarget" && (
          <div className="flex items-center gap-2 text-sm">
            <select className={cn(inputClass, "w-20")} value={times} onChange={(e) => setTimes(Number(e.target.value))} aria-label="Times per week">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span className="text-muted">times a week, any days. The other days are rest days.</span>
          </div>
        )}
      </fieldset>

      <Field label="Identity (optional)" htmlFor={id.identity}>
        <input id={id.identity} className={inputClass} value={identity} maxLength={140} onChange={(e) => setIdentity(e.target.value)} placeholder="I am becoming…" />
      </Field>

      {!isCoding && (
        <Field label="Category" htmlFor={id.cat}>
          <select id={id.cat} className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as HabitCategory)}>
            <option value="custom">Personal</option>
            <option value="fitness">Fitness</option>
            <option value="reading">Reading</option>
            <option value="coding">Coding</option>
          </select>
        </Field>
      )}

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Icon and color</legend>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Icon">
          {HABIT_ICONS.map((i) => {
            const Icon = HABIT_ICON_COMPONENTS[i];
            return (
              <button
                key={i}
                type="button"
                aria-pressed={icon === i}
                aria-label={i}
                onClick={() => setIcon(i)}
                className={cn("grid size-9 place-items-center rounded-lg border", icon === i ? "border-accent bg-accent-soft text-accent" : "border-line text-muted")}
              >
                <Icon size={17} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Color">
          {HABIT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={color === c}
              aria-label={c}
              onClick={() => setColor(c)}
              className={cn("size-8 rounded-lg border-2", HABIT_COLOR_CLASSES[c], color === c ? "border-ink" : "border-transparent")}
            />
          ))}
        </div>
      </fieldset>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid}>
          {habit ? "Save changes" : "Add habit"}
        </Button>
      </div>
    </form>
  );
}
