"use client";

import { useSyncExternalStore } from "react";
import { deviceTimeZone } from "@/lib/dates";
import type { AppState } from "@/domain/types";
import { actionContext, getState, onLocalChange, replaceState, resetAll } from "@/store/app-store";
import { settleCredit } from "@/domain/state";
import { localRepository, parseStoredState } from "@/storage/local";
import { isEmptyState, mergeStates } from "./merge";
import { ConflictError, OutdatedAppError, StateTooLargeError, push, reconcile, syncErrorMessage, type CloudAdapter } from "./reconcile";
import { cloudConfigured, supabase } from "./supabase";
import { clearEntitlement, refreshEntitlement } from "./plan";
import { allSetAsides, expiredSetAsides, guestProgressNeedsConsent, localDataOnSignIn, setAsideKey, setAsidesFor } from "./ownership";
import { SIGNUPS_OPEN } from "@/lib/signups";
import { importBackup, type ImportResult } from "@/storage/import";

/**
 * Background cloud sync for signed-in users. Local state stays the source of
 * truth for the UI, so the app works offline and instantly. Changes are
 * pushed shortly after they happen and pulled when the tab regains focus.
 */

export type SyncPhase = "disabled" | "signed-out" | "syncing" | "synced" | "offline" | "error";

export interface SyncStatus {
  phase: SyncPhase;
  /** False until we know whether someone is signed in. */
  authChecked: boolean;
  email?: string;
  lastSyncedAt?: string;
  error?: string;
  /** A one-off explanation, e.g. that another account's progress was set aside on this device. */
  notice?: string;
  /**
   * A session arrived while this browser holds guest progress. Nothing syncs, and the app treats the
   * person as signed out, until they answer (confirmClaim / declineClaim).
   */
  claim?: { email?: string };
}

const META_KEY = "bitbybit:sync-meta";
const PUSH_DELAY_MS = 1500;
const PULL_THROTTLE_MS = 30_000;

let status: SyncStatus = { phase: cloudConfigured ? "signed-out" : "disabled", authChecked: !cloudConfigured };
const listeners = new Set<() => void>();
let started = false;
let userId: string | null = null;
let busy = false;
let pending = false;
let pushTimer: number | undefined;
let lastPullAt = 0;
/** The account behind `status.claim`. `userId` stays null meanwhile, which is what stops every sync path. */
let awaitingClaim: { uid: string; email?: string } | null = null;

function setStatus(next: Partial<SyncStatus>) {
  status = { ...status, ...next };
  for (const l of listeners) l();
}

/** Current status outside React. */
export function getSyncStatus(): SyncStatus {
  return status;
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => status,
  );
}

function readMeta(): { userId: string; revision: number } | null {
  try {
    const raw = localStorage.getItem(META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeMeta(meta: { userId: string; revision: number } | null) {
  try {
    if (meta) localStorage.setItem(META_KEY, JSON.stringify(meta));
    else localStorage.removeItem(META_KEY);
  } catch {
    // ignore
  }
}

function revisionFor(uid: string): number {
  const meta = readMeta();
  return meta?.userId === uid ? meta.revision : 0;
}

/** Re-credit in-window days that records from several devices now complete. */
function settle(merged: AppState): AppState {
  return settleCredit(merged, actionContext(merged));
}

function parseRemote(raw: unknown): AppState | null {
  const r = parseStoredState(JSON.stringify(raw), new Date().toISOString(), deviceTimeZone());
  return r.issue ? null : r.state;
}

const adapter: CloudAdapter = {
  async load() {
    const db = supabase()!;
    const { data, error } = await db.from("user_state").select("state, revision").maybeSingle();
    if (error) throw error;
    return data ? { state: data.state, revision: data.revision } : null;
  },
  async save(state, expectedRevision) {
    const db = supabase()!;
    const { data, error } = await db.rpc("save_state", { p_state: state, p_expected_revision: expectedRevision });
    if (error) {
      if (error.code === "40001") throw new ConflictError();
      if (error.code === "22023") throw new OutdatedAppError();
      // Check violation on user_state.state_size.
      if (error.code === "23514" && /state_size/.test(error.message)) throw new StateTooLargeError();
      throw error;
    }
    return data as number;
  },
};

async function run(kind: "reconcile" | "push") {
  if (!userId) return;
  if (busy) {
    pending = true;
    return;
  }
  const local = getState();
  if (!local) return;
  busy = true;
  setStatus({ phase: "syncing", error: undefined });
  const uid = userId;
  try {
    const result = await (kind === "push" ? push : reconcile)(local, revisionFor(uid), adapter, parseRemote, settle);
    if (uid !== userId) return; // signed out meanwhile
    writeMeta({ userId: uid, revision: result.revision });
    if (result.state !== local) {
      // Something came from the cloud. Fold it into whatever the user has done since we started.
      const current = getState();
      if (current === local || !current) replaceState(result.state);
      else {
        replaceState(settle(mergeStates(current, result.state)));
        pending = true; // push the combined result
      }
    }
    lastPullAt = Date.now();
    setStatus({ phase: "synced", lastSyncedAt: new Date().toISOString() });
  } catch (e) {
    const online = typeof navigator === "undefined" || navigator.onLine;
    setStatus({ phase: online ? "error" : "offline", error: syncErrorMessage(e, online) });
  } finally {
    busy = false;
    if (pending) {
      pending = false;
      void run("push");
    }
  }
}

function schedulePush() {
  if (!userId) return;
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => void run("push"), PUSH_DELAY_MS);
}

/**
 * Every session passes through here, however it was created, so this is where guest progress is
 * protected: a link made by someone else must not be able to pull it into their account.
 * Checked on each auth event, so answering in one tab also settles the others.
 */
function onSession(uid: string, email?: string) {
  const local = getState();
  if (userId !== uid && guestProgressNeedsConsent(readMeta()?.userId ?? null, !local || isEmptyState(local))) {
    awaitingClaim = { uid, email };
    setStatus({ claim: { email } });
    return;
  }
  signedIn(uid, email);
}

/** "Yes, add this device's progress to that account." */
export function confirmClaim() {
  if (!awaitingClaim) return;
  const { uid, email } = awaitingClaim;
  signedIn(uid, email);
}

/** "Not my account." Ends the session in this browser only; guest progress stays exactly as it was. */
export async function declineClaim() {
  if (!awaitingClaim) return;
  await supabase()?.auth.signOut({ scope: "local" });
  signedOut();
}

function signedIn(uid: string, email?: string) {
  awaitingClaim = null;
  const changedUser = userId !== uid;
  if (changedUser) claimLocalData(uid);
  userId = uid;
  setStatus({ email, claim: undefined, phase: status.phase === "synced" && !changedUser ? "synced" : "syncing" });
  if (changedUser) {
    void run("reconcile");
    void refreshEntitlement(uid);
  }
}

function storageKeys(): string[] {
  try {
    return Object.keys(localStorage);
  } catch {
    return [];
  }
}

function removeKeys(keys: string[]) {
  for (const k of keys) {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  }
}

/**
 * Before syncing as `uid`, make sure the data on this device may join that account.
 * Another account's data (left behind when its session ended without "Sign out") is set aside
 * under its owner's id and cleared, so it can never be merged into someone else's account.
 * Copies set aside for `uid` earlier are merged back in, so changes that hadn't synced aren't lost.
 */
function claimLocalData(uid: string) {
  const now = new Date().toISOString();
  removeKeys(expiredSetAsides(storageKeys(), now));
  const owner = readMeta()?.userId ?? null;
  if (owner !== null && localDataOnSignIn(owner, uid) === "set-aside") {
    window.clearTimeout(pushTimer);
    const raw = localRepository.read();
    if (raw) {
      try {
        localStorage.setItem(setAsideKey(owner, now), raw);
      } catch {
        localRepository.backup(raw, now); // storage full: keep it under the generic backup key
      }
    }
    resetAll();
    setStatus({ notice: "This device had progress from a different account. It was set aside, and you're seeing this account's progress." });
  }
  const mine = setAsidesFor(storageKeys(), uid);
  const current = getState();
  if (mine.length && current) {
    let state: AppState = current;
    for (const key of mine) {
      const raw = localStorage.getItem(key);
      const result: ImportResult | null = raw ? importBackup(state, raw, now, deviceTimeZone()) : null;
      if (result?.ok) state = result.state;
    }
    replaceState(state);
    removeKeys(mine);
  }
  // Record the owner now, so data made before the first successful sync still belongs to this account.
  writeMeta({ userId: uid, revision: revisionFor(uid) });
}

/** "Erase all data" also removes progress set aside from other accounts on this device. */
export function clearSetAsideCopies() {
  removeKeys(allSetAsides(storageKeys()));
}

/** Re-read the plan, e.g. after returning from checkout. */
export function refreshPlan() {
  if (userId) void refreshEntitlement(userId);
}

function signedOut() {
  userId = null;
  awaitingClaim = null;
  clearEntitlement();
  setStatus({ phase: "signed-out", email: undefined, claim: undefined, lastSyncedAt: undefined, error: undefined, notice: undefined });
}

/** Start listening for auth changes. Safe to call many times. */
export function startSync() {
  if (started || !cloudConfigured || typeof window === "undefined") return;
  started = true;
  const db = supabase()!;
  void db.auth
    .getSession()
    .then(({ data }) => {
      if (data.session) onSession(data.session.user.id, data.session.user.email ?? undefined);
    })
    .finally(() => setStatus({ authChecked: true }));
  db.auth.onAuthStateChange((_event, session) => {
    if (session) onSession(session.user.id, session.user.email ?? undefined);
    else signedOut();
  });
  onLocalChange(() => schedulePush());
  const pull = () => {
    if (userId && Date.now() - lastPullAt > PULL_THROTTLE_MS) {
      void run("reconcile");
      void refreshEntitlement(userId);
    }
  };
  window.addEventListener("focus", pull);
  window.addEventListener("online", () => userId && void run("reconcile"));
}

export async function sendMagicLink(email: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const db = supabase();
  if (!db) return { ok: false, message: "Accounts aren't available yet." };
  const { error } = await db.auth.signInWithOtp({
    email,
    // Invite-only beta: a link only goes to accounts that already exist, unless sign-ups are opened.
    options: { emailRedirectTo: `${window.location.origin}/auth/callback`, shouldCreateUser: SIGNUPS_OPEN },
  });
  return error ? { ok: false, message: signInErrorMessage(error) } : { ok: true };
}

export function signInErrorMessage(error: { message: string; code?: string; status?: number }): string {
  if (error.code === "otp_disabled" || error.code === "signup_disabled" || /signups? not allowed/i.test(error.message)) {
    return "Accounts are invite-only during the beta, and this email doesn't have an invite yet. You can keep using BitByBit as a guest; your progress stays on this device.";
  }
  if (error.code === "over_email_send_rate_limit" || error.status === 429) {
    return "Too many sign-in emails were sent recently. Please wait a few minutes and try again.";
  }
  return "Couldn't send a sign-in link. Check the address and try again.";
}

/** Sign out and remove this device's copy (it stays in the account). */
export async function signOut() {
  const db = supabase();
  window.clearTimeout(pushTimer);
  if (userId) await run("push");
  await db?.auth.signOut();
  writeMeta(null);
  signedOut();
  resetAll();
}

export async function deleteAccount(): Promise<{ ok: true } | { ok: false; message: string }> {
  const db = supabase();
  if (!db || !userId) return { ok: false, message: "You're not signed in." };
  const { error } = await db.rpc("delete_my_account");
  if (error) {
    return {
      ok: false,
      message: /active subscription/.test(error.message)
        ? "You still have an active Pro subscription. Cancel it in Manage billing first so you aren't charged again, then delete your account."
        : "Couldn't delete your account. Please try again.",
    };
  }
  await db.auth.signOut();
  writeMeta(null);
  signedOut();
  resetAll();
  return { ok: true };
}

export async function submitFeedback(input: { kind: "bug" | "idea" | "question" | "other"; message: string; questionId?: string }) {
  const db = supabase();
  if (!db) return { ok: false as const, message: "Feedback isn't available on this site." };
  // Guests go through a database function that limits how much they can send.
  const { error } = userId
    ? await db.from("feedback").insert({ kind: input.kind, message: input.message, question_id: input.questionId ?? null })
    : await db.rpc("submit_guest_feedback", { p_kind: input.kind, p_message: input.message, p_question_id: input.questionId ?? null });
  if (error) return { ok: false as const, message: error.code === "54000" ? "You've sent a lot of feedback recently. Please try again later." : "Couldn't send. Please try again." };
  return { ok: true as const };
}
