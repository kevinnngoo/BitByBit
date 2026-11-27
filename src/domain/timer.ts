import { addSession } from "./state";
import type { ActionContext } from "./state";
import type { AppState, FocusTimer, SessionActivity } from "./types";

/**
 * Focus timer. Stores timestamps instead of ticking a counter, so elapsed
 * time stays correct across refreshes, sleeping laptops and background tabs.
 */

const MAX_MS = 24 * 60 * 60 * 1000;

export function elapsedMs(timer: FocusTimer, nowMs: number): number {
  const running = timer.runningSince ? Math.max(0, nowMs - Date.parse(timer.runningSince)) : 0;
  return Math.min(MAX_MS, timer.accumulatedMs + running);
}

export function startTimer(
  state: AppState,
  opts: { plannedMinutes: number; activity: SessionActivity; project?: string },
  ctx: ActionContext,
): AppState {
  if (state.timer) return state;
  return {
    ...state,
    timer: {
      startedAt: ctx.now,
      startDate: ctx.today,
      plannedMinutes: Math.max(1, Math.min(240, Math.round(opts.plannedMinutes))),
      accumulatedMs: 0,
      runningSince: ctx.now,
      activity: opts.activity,
      ...(opts.project?.trim() ? { project: opts.project.trim() } : {}),
    },
  };
}

export function pauseTimer(state: AppState, ctx: ActionContext): AppState {
  const t = state.timer;
  if (!t?.runningSince) return state;
  const { runningSince: _, ...rest } = t;
  void _;
  return { ...state, timer: { ...rest, accumulatedMs: elapsedMs(t, Date.parse(ctx.now)) } };
}

export function resumeTimer(state: AppState, ctx: ActionContext): AppState {
  const t = state.timer;
  if (!t || t.runningSince) return state;
  return { ...state, timer: { ...t, runningSince: ctx.now } };
}

export function cancelTimer(state: AppState): AppState {
  if (!state.timer) return state;
  const { timer: _, ...rest } = state;
  void _;
  return rest;
}

/** Whole minutes a finished timer is worth (rounded to nearest, at least 1 if any time passed). */
export function timerMinutes(timer: FocusTimer, nowMs: number): number {
  const ms = elapsedMs(timer, nowMs);
  if (ms < 30_000) return 0;
  return Math.max(1, Math.round(ms / 60_000));
}

/**
 * Stop the timer and log it as a coding session on the day it started.
 * Under 30 seconds is discarded rather than logged.
 */
export function finishTimer(state: AppState, ctx: ActionContext, notes?: string): AppState {
  const t = state.timer;
  if (!t) return state;
  const minutes = timerMinutes(t, Date.parse(ctx.now));
  const cleared = cancelTimer(state);
  if (minutes === 0) return cleared;
  return addSession(
    cleared,
    {
      date: t.startDate,
      durationMinutes: minutes,
      activity: t.activity,
      project: t.project,
      notes: notes?.trim() || undefined,
    },
    ctx,
  );
}
