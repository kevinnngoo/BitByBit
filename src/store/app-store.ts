"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { deviceTimeZone, hourInZone, isValidTimeZone, localDateInZone, type LocalDate } from "@/lib/dates";
import type { ActionContext } from "@/domain/state";
import type { AppState } from "@/domain/types";
import { localRepository, parseStoredState, STORAGE_KEY, type LoadIssue } from "@/storage/local";

/**
 * Client store: holds AppState in memory, persists every change to
 * localStorage, and syncs across tabs. Business logic lives in
 * `@/domain/state`; this file only wires it to React.
 */

export type StoreSnapshot =
  | { status: "loading" }
  | { status: "ready"; state: AppState; issue?: LoadIssue; saveFailed: boolean };

const LOADING: StoreSnapshot = { status: "loading" };

let snapshot: StoreSnapshot = LOADING;
const listeners = new Set<() => void>();
let initialized = false;

function emit() {
  for (const l of listeners) l();
}

function nowIso() {
  return new Date().toISOString();
}

function load() {
  const raw = localRepository.read();
  const result = parseStoredState(raw, nowIso(), deviceTimeZone());
  if (result.issue && raw !== null) localRepository.backup(raw, nowIso());
  snapshot = { status: "ready", state: result.state, issue: result.issue, saveFailed: false };
}

function init() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  load();
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      load();
      emit();
    }
  });
}

function subscribe(listener: () => void) {
  init();
  listeners.add(listener);
  // init() may have just loaded synchronously; make sure the subscriber sees it.
  if (snapshot.status === "ready") queueMicrotask(listener);
  return () => listeners.delete(listener);
}

export function useStore(): StoreSnapshot {
  return useSyncExternalStore(subscribe, () => snapshot, () => LOADING);
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function userTimeZone(state: AppState): string {
  return isValidTimeZone(state.profile.timeZone) ? state.profile.timeZone : deviceTimeZone();
}

const DEVICE_ID_KEY = "bitbybit:device-id";
let deviceIdCache: string | null = null;

/** A random id for this browser, kept outside the synced state. Only used to break ties between edits. */
function deviceId(): string {
  if (deviceIdCache) return deviceIdCache;
  try {
    deviceIdCache = window.localStorage.getItem(DEVICE_ID_KEY);
    if (!deviceIdCache) {
      deviceIdCache = newId();
      window.localStorage.setItem(DEVICE_ID_KEY, deviceIdCache);
    }
  } catch {
    deviceIdCache = newId();
  }
  return deviceIdCache;
}

export function actionContext(state: AppState): ActionContext {
  const now = new Date();
  return { now: now.toISOString(), today: localDateInZone(userTimeZone(state), now), newId, deviceId: deviceId() };
}

type ChangeListener = (state: AppState) => void;
const changeListeners = new Set<ChangeListener>();

/** Notified after every local (user-initiated) change. Used by cloud sync. */
export function onLocalChange(listener: ChangeListener): () => void {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}

/** Current state, or null before the store has loaded. */
export function getState(): AppState | null {
  init();
  return snapshot.status === "ready" ? snapshot.state : null;
}

/** Replace state with a copy from sync (no change notification, so it isn't pushed back). */
export function replaceState(next: AppState) {
  init();
  const saved = localRepository.write(next);
  snapshot = { status: "ready", state: next, saveFailed: !saved };
  emit();
}

/** Apply a pure transition and persist the result. */
export function dispatch(update: (state: AppState, ctx: ActionContext) => AppState): AppState | null {
  init();
  if (snapshot.status !== "ready") return null;
  const prev = snapshot.state;
  const next = update(prev, actionContext(prev));
  if (next === prev) return prev;
  const saved = localRepository.write(next);
  snapshot = { status: "ready", state: next, saveFailed: !saved };
  emit();
  for (const l of changeListeners) l(next);
  return next;
}

/** Erase everything (after explicit confirmation in the UI). */
export function resetAll() {
  localRepository.clear();
  load();
  emit();
}

/**
 * Today's local date in the user's timezone. Re-checks every minute and when
 * the tab regains focus, so the app rolls over at local midnight.
 */
export function useToday(state: AppState | null): { today: LocalDate; hour: number } | null {
  const tz = state ? userTimeZone(state) : null;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    const id = window.setInterval(bump, 60_000);
    document.addEventListener("visibilitychange", bump);
    window.addEventListener("focus", bump);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", bump);
      window.removeEventListener("focus", bump);
    };
  }, []);
  if (!tz) return null;
  void tick;
  const now = new Date();
  return { today: localDateInZone(tz, now), hour: hourInZone(tz, now) };
}
