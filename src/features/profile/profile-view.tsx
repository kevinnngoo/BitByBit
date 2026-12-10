"use client";

import { Archive, ArchiveRestore, Download, Monitor, Moon, Pencil, Plus, Sun, Trash2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { HabitIcon } from "@/components/habit-icon";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Card, Field, Pill, SectionTitle, inputClass } from "@/components/ui/primitives";
import { describeSchedule, currentSchedule } from "@/domain/schedule";
import { addHabit, deleteHabit, setHabitArchived, updateHabit, updateProfile, type HabitDraft } from "@/domain/state";
import type { AppState, Habit } from "@/domain/types";
import { deviceTimeZone } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { applyTheme } from "@/lib/theme";
import { dispatch, resetAll, useStore } from "@/store/app-store";
import { HabitFormDialog } from "./habit-form";
import { AccountCard, FeedbackCard } from "../account/account-card";
import { UsageSharing } from "../telemetry/usage-sharing";
import { InstallCard } from "../pwa/install-card";
import { PlanCard } from "../billing/plan-card";
import { ImportBackup } from "./import-backup";
import { clearSetAsideCopies } from "@/sync/engine";
import { dataSizeWarning } from "@/storage/size";
import { serializeState } from "@/storage/local";
import Link from "next/link";

export function ProfileView() {
  const snap = useStore();
  if (snap.status !== "ready") return null;
  return <Profile state={snap.state} />;
}

function Profile({ state }: { state: AppState }) {
  const [editing, setEditing] = useState<Habit | "new" | null>(null);
  const [deleting, setDeleting] = useState<Habit | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const nameId = useId();
  const device = deviceTimeZone();
  const { profile } = state;

  function save(draft: HabitDraft) {
    if (editing === "new") dispatch((s, ctx) => addHabit(s, draft, ctx));
    else if (editing) {
      const id = editing.id;
      dispatch((s, ctx) => updateHabit(s, id, draft, ctx));
    }
    setEditing(null);
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bitbybit-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const sizeWarning = useMemo(() => dataSizeWarning(serializeState(state).length), [state]);
  const active = state.habits.filter((h) => !h.archived);
  const archived = state.habits.filter((h) => h.archived);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Profile</h1>
        <p className="mt-1 text-muted">Habits, preferences, and your data.</p>
      </header>

      <section aria-labelledby="account-title">
        <SectionTitle id="account-title">Account</SectionTitle>
        <AccountCard />
      </section>

      <section aria-labelledby="plan-title">
        <SectionTitle id="plan-title">Plan</SectionTitle>
        <PlanCard />
      </section>

      <InstallCard />

      <section aria-labelledby="habits-title">
        <SectionTitle
          id="habits-title"
          action={
            <Button size="sm" variant="secondary" onClick={() => setEditing("new")}>
              <Plus size={15} aria-hidden="true" /> New habit
            </Button>
          }
        >
          Habits
        </SectionTitle>
        <Card className="p-0">
          <ul className="divide-y divide-line">
            {active.map((h) => (
              <HabitItem key={h.id} habit={h} onEdit={() => setEditing(h)} onArchive={() => dispatch((s, c) => setHabitArchived(s, h.id, true, c))} onDelete={() => setDeleting(h)} />
            ))}
            {active.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">No active habits. Add one to get started.</li>}
          </ul>
        </Card>
        {archived.length > 0 && (
          <div className="mt-4">
            <h3 className="mb-2 text-sm font-semibold text-muted">Archived</h3>
            <p className="mb-2 text-xs text-faint">Archived habits keep their history and still appear in your Bit Calendar.</p>
            <Card className="p-0">
              <ul className="divide-y divide-line">
                {archived.map((h) => (
                  <HabitItem key={h.id} habit={h} archived onArchive={() => dispatch((s, c) => setHabitArchived(s, h.id, false, c))} onDelete={() => setDeleting(h)} />
                ))}
              </ul>
            </Card>
          </div>
        )}
      </section>

      <section aria-labelledby="prefs-title">
        <SectionTitle id="prefs-title">Preferences</SectionTitle>
        <Card className="flex flex-col gap-5">
          <Field label="Display name" htmlFor={nameId}>
            <input
              id={nameId}
              className={cn(inputClass, "max-w-xs")}
              defaultValue={profile.displayName ?? ""}
              maxLength={40}
              onBlur={(e) => dispatch((s) => updateProfile(s, { displayName: e.target.value.trim() || undefined }))}
            />
          </Field>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Theme</legend>
            <div className="flex gap-2">
              {(
                [
                  ["system", "System", Monitor],
                  ["light", "Light", Sun],
                  ["dark", "Dark", Moon],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={profile.theme === value}
                  onClick={() => {
                    applyTheme(value);
                    dispatch((s) => updateProfile(s, { theme: value }));
                  }}
                  className={cn(
                    "flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold",
                    profile.theme === value ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-ink",
                  )}
                >
                  <Icon size={15} aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Week starts on</legend>
            <div className="flex gap-2">
              {(
                [
                  [1, "Monday"],
                  [0, "Sunday"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={profile.weekStartsOn === value}
                  onClick={() => dispatch((s) => updateProfile(s, { weekStartsOn: value }))}
                  className={cn(
                    "h-10 rounded-lg border px-3 text-sm font-semibold",
                    profile.weekStartsOn === value ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-ink",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <p className="text-sm font-semibold">Timezone</p>
            <p className="mt-1 text-sm text-muted">
              Your days roll over at midnight in <span className="font-medium text-ink">{profile.timeZone}</span>.
            </p>
            {device !== profile.timeZone && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted">This device is set to {device}.</span>
                <Button size="sm" variant="secondary" onClick={() => dispatch((s) => updateProfile(s, { timeZone: device }))}>
                  Switch to {device}
                </Button>
              </div>
            )}
          </div>
        </Card>
      </section>

      <section aria-labelledby="data-title">
        <SectionTitle id="data-title">Your data</SectionTitle>
        <Card className="flex flex-col gap-4">
          <p className="text-sm text-muted">
            Your progress is saved in this browser, and in your account if you&apos;re signed in. Export a copy anytime, and import it here or on another device to restore it.
          </p>
          {sizeWarning && <p className="text-sm text-muted">{sizeWarning}</p>}
          {state.reports.length > 0 && (
            <p className="text-sm text-muted">
              <Pill>{state.reports.length}</Pill> question report{state.reports.length === 1 ? "" : "s"} saved on this device.
            </p>
          )}
          <UsageSharing />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={exportData}>
              <Download size={16} aria-hidden="true" /> Export data (JSON)
            </Button>
            <ImportBackup state={state} />
            <Button variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => setResetOpen(true)}>
              <Trash2 size={16} aria-hidden="true" /> Erase all data
            </Button>
          </div>
        </Card>
      </section>

      <section id="feedback" aria-labelledby="feedback-title" className="scroll-mt-20">
        <SectionTitle id="feedback-title">Feedback</SectionTitle>
        <FeedbackCard />
        <p className="mt-4 flex gap-4 text-xs text-faint">
          <Link href="/privacy" className="hover:text-ink hover:underline">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-ink hover:underline">
            Terms
          </Link>
        </p>
      </section>

      <HabitFormDialog open={editing !== null} onClose={() => setEditing(null)} habit={editing && editing !== "new" ? editing : undefined} onSave={save} />

      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name ?? "habit"}?`}
        description="This permanently removes the habit and all of its history, including its bits in your calendar. Archiving keeps the history instead."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          {deleting && !deleting.archived && (
            <Button
              variant="secondary"
              onClick={() => {
                const id = deleting.id;
                dispatch((s, c) => setHabitArchived(s, id, true, c));
                setDeleting(null);
              }}
            >
              Archive instead
            </Button>
          )}
          <Button
            variant="danger"
            onClick={() => {
              const id = deleting!.id;
              dispatch((s, c) => deleteHabit(s, id, c));
              setDeleting(null);
            }}
          >
            Delete permanently
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Erase all BitByBit data?"
        description="This deletes every habit, completion, challenge, and session stored in this browser, including progress set aside from other accounts. It can't be undone. Export first if you want a copy."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setResetOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setResetOpen(false);
              clearSetAsideCopies();
              resetAll();
            }}
          >
            Erase everything
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function HabitItem({
  habit,
  archived,
  onEdit,
  onArchive,
  onDelete,
}: {
  habit: Habit;
  archived?: boolean;
  onEdit?: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <HabitIcon icon={habit.icon} color={habit.color} className={archived ? "opacity-60" : undefined} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium">
          <Link href={`/habit?id=${encodeURIComponent(habit.id)}`} className="hover:underline">
            {habit.name}
          </Link>
          {habit.isExample && <Pill>Example</Pill>}
        </p>
        <p className="truncate text-xs text-faint">
          {describeSchedule(currentSchedule(habit))} · Min: {habit.minimumGoal.label}
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        {onEdit && (
          <IconButton label={`Edit ${habit.name}`} onClick={onEdit}>
            <Pencil size={16} />
          </IconButton>
        )}
        {(archived || habit.track !== "coding") && (
          <IconButton label={archived ? `Restore ${habit.name}` : `Archive ${habit.name}`} onClick={onArchive}>
            {archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
          </IconButton>
        )}
        {habit.track !== "coding" && (
          <IconButton label={`Delete ${habit.name}`} onClick={onDelete}>
            <Trash2 size={16} />
          </IconButton>
        )}
      </div>
    </li>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink">
      {children}
    </button>
  );
}
