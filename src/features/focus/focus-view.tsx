"use client";

import { Pause, Play, Square, Timer, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Card, Field, Pill, inputClass } from "@/components/ui/primitives";
import { codingHabit } from "@/domain/state";
import { cancelTimer, elapsedMs, finishTimer, pauseTimer, resumeTimer, startTimer, timerMinutes } from "@/domain/timer";
import { SESSION_ACTIVITY_TYPES, type AppState, type FocusTimer, type SessionActivity } from "@/domain/types";
import { cn } from "@/lib/cn";
import { dispatch, useStore } from "@/store/app-store";
import { ACTIVITY_LABELS } from "../sessions/session-dialog";

const PRESETS = [15, 25, 45, 60];

/** Re-render every `ms` while `active`. */
export function useNow(active: boolean, ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [active, ms]);
  return now;
}

export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function FocusView() {
  const snap = useStore();
  if (snap.status !== "ready") return null;
  const state = snap.state;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Focus</h1>
        <p className="mt-1 text-muted">Time a coding session. When you finish, it&apos;s logged automatically and counts toward your full goal.</p>
      </header>
      {state.timer ? <Running state={state} timer={state.timer} /> : <Setup state={state} />}
    </div>
  );
}

function Setup({ state }: { state: AppState }) {
  const goal = codingHabit(state)?.fullGoal?.amount ?? 45;
  const [minutes, setMinutes] = useState(PRESETS.includes(goal) ? goal : 25);
  const [activity, setActivity] = useState<SessionActivity>("project");
  const [project, setProject] = useState("");
  const ids = { minutes: useId(), activity: useId(), project: useId() };
  const valid = Number.isInteger(minutes) && minutes >= 1 && minutes <= 240;

  return (
    <Card className="flex flex-col gap-5">
      <Field label="How long?" htmlFor={ids.minutes} hint={`Your full coding goal is ${goal} minutes a day. Sessions on the same day add up.`}>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={minutes === p}
              onClick={() => setMinutes(p)}
              className={cn("h-10 rounded-lg border px-4 text-sm font-semibold", minutes === p ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-ink")}
            >
              {p} min
            </button>
          ))}
          <input
            id={ids.minutes}
            type="number"
            min={1}
            max={240}
            aria-label="Custom minutes"
            value={Number.isNaN(minutes) ? "" : minutes}
            onChange={(e) => setMinutes(e.target.valueAsNumber)}
            className={cn(inputClass, "w-24")}
          />
        </div>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="What are you working on?" htmlFor={ids.activity}>
          <select id={ids.activity} className={inputClass} value={activity} onChange={(e) => setActivity(e.target.value as SessionActivity)}>
            {SESSION_ACTIVITY_TYPES.map((a) => (
              <option key={a} value={a}>
                {ACTIVITY_LABELS[a]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Project (optional)" htmlFor={ids.project}>
          <input id={ids.project} className={inputClass} value={project} maxLength={80} onChange={(e) => setProject(e.target.value)} placeholder="e.g. TradeOps" />
        </Field>
      </div>
      <Button size="lg" disabled={!valid} onClick={() => dispatch((s, ctx) => startTimer(s, { plannedMinutes: minutes, activity, project }, ctx))}>
        <Play size={18} aria-hidden="true" /> Start focus session
      </Button>
    </Card>
  );
}

function Running({ state, timer }: { state: AppState; timer: FocusTimer }) {
  const running = !!timer.runningSince;
  const now = useNow(true);
  const elapsed = elapsedMs(timer, now);
  const planned = timer.plannedMinutes * 60_000;
  const reached = elapsed >= planned;
  const progress = Math.min(1, elapsed / planned);
  const [finishOpen, setFinishOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const notesId = useId();
  void state;

  // Show the time in the browser tab, so it's visible from other tabs.
  useEffect(() => {
    const previous = document.title;
    document.title = `${running ? "▶" : "❚❚"} ${formatClock(elapsed)} · Focus · BitByBit`;
    return () => {
      document.title = previous;
    };
  }, [elapsed, running]);

  const minutes = timerMinutes(timer, now);

  return (
    <Card className="flex flex-col items-center gap-6 py-8 text-center">
      <div className="flex flex-wrap justify-center gap-2">
        <Pill tone={running ? "accent" : "warning"}>{running ? "Focusing" : "Paused"}</Pill>
        <Pill>{ACTIVITY_LABELS[timer.activity]}</Pill>
        {timer.project && <Pill>{timer.project}</Pill>}
      </div>

      <ProgressRing progress={progress} reached={reached}>
        <span className="font-display text-5xl font-bold tabular-nums tracking-tight" role="timer" aria-live="off" aria-label={`Elapsed ${formatClock(elapsed)}`}>
          {formatClock(elapsed)}
        </span>
        <span className="mt-1 text-sm text-muted">of {timer.plannedMinutes} min</span>
      </ProgressRing>

      <p className="min-h-5 text-sm text-muted" aria-live="polite">
        {reached ? "Planned time reached. Keep going or finish when you're ready." : running ? "Stay with it. One bit at a time." : "Paused. Resume when you're ready."}
      </p>

      <div className="flex flex-wrap justify-center gap-2">
        {running ? (
          <Button variant="secondary" size="lg" onClick={() => dispatch((s, ctx) => pauseTimer(s, ctx))}>
            <Pause size={18} aria-hidden="true" /> Pause
          </Button>
        ) : (
          <Button variant="secondary" size="lg" onClick={() => dispatch((s, ctx) => resumeTimer(s, ctx))}>
            <Play size={18} aria-hidden="true" /> Resume
          </Button>
        )}
        <Button size="lg" onClick={() => setFinishOpen(true)}>
          <Square size={16} aria-hidden="true" /> Finish
        </Button>
        <Button variant="ghost" size="lg" onClick={() => setCancelOpen(true)}>
          <X size={18} aria-hidden="true" /> Cancel
        </Button>
      </div>

      <Dialog
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        title={minutes > 0 ? `Log ${minutes} minute${minutes === 1 ? "" : "s"}?` : "Too short to log"}
        description={minutes > 0 ? "This is saved as a coding session on the day you started." : "Sessions under 30 seconds aren't logged. Finishing will discard this one."}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            dispatch((s, ctx) => finishTimer(s, ctx, notes));
            setFinishOpen(false);
          }}
        >
          {minutes > 0 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={notesId} className="text-sm font-semibold">
                What did you get done? (optional)
              </label>
              <textarea id={notesId} value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} className={cn(inputClass, "h-20 resize-none py-2")} />
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setFinishOpen(false)}>
              Keep going
            </Button>
            <Button type="submit">{minutes > 0 ? "Log session" : "Discard"}</Button>
          </div>
        </form>
      </Dialog>

      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this session?" description="The time won't be logged.">
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCancelOpen(false)}>
            Keep going
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              dispatch((s) => cancelTimer(s));
              setCancelOpen(false);
            }}
          >
            Cancel session
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}

function ProgressRing({ progress, reached, children }: { progress: number; reached: boolean; children: React.ReactNode }) {
  const r = 92;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid size-56 place-items-center">
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--surface-3)" strokeWidth="10" />
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={reached ? "var(--xp)" : "var(--accent-fill)"}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          style={{ transition: "stroke-dashoffset 1s linear" }}
        />
      </svg>
      <div className="relative flex flex-col items-center">{children}</div>
    </div>
  );
}

/** Small chip shown elsewhere in the app while a timer is active. */
export function TimerChip({ timer }: { timer: FocusTimer }) {
  const now = useNow(true);
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums">
      <Timer size={14} aria-hidden="true" />
      {formatClock(elapsedMs(timer, now))}
      {!timer.runningSince && <span className="text-xs">(paused)</span>}
    </span>
  );
}
