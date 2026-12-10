"use client";

import { useSyncExternalStore } from "react";
import { metricEventsFor, type MetricEvent } from "@/domain/beta-metrics";
import { localDateInZone } from "@/lib/dates";
import { buildErrorReport } from "@/lib/scrub-error";
import { getState, onLocalChange, userTimeZone } from "@/store/app-store";
import { supabase } from "@/sync/supabase";

/**
 * Beta telemetry: anonymous daily counters and scrubbed error reports (see the beta_telemetry
 * migration). Nothing is sent when accounts aren't configured, when the person turns it off in
 * Profile, or when the browser sends Global Privacy Control.
 */
const OPT_OUT_KEY = "bitbybit:telemetry-off";
const SENT_KEY = "bitbybit:metrics-sent";
const MAX_ERRORS_PER_PAGE = 5;
const RELEASE = (process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "dev").slice(0, 12);

const listeners = new Set<() => void>();

function gpc(): boolean {
  return typeof navigator !== "undefined" && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function telemetryEnabled(): boolean {
  if (typeof window === "undefined" || gpc()) return false;
  try {
    return localStorage.getItem(OPT_OUT_KEY) !== "1";
  } catch {
    return false;
  }
}

export function setTelemetryEnabled(on: boolean) {
  try {
    if (on) localStorage.removeItem(OPT_OUT_KEY);
    else localStorage.setItem(OPT_OUT_KEY, "1");
  } catch {
    // Storage unavailable: nothing is sent anyway.
  }
  for (const l of listeners) l();
}

export function useTelemetrySetting(): { enabled: boolean; blockedByBrowser: boolean } {
  const enabled = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    telemetryEnabled,
    () => false,
  );
  return { enabled, blockedByBrowser: typeof window !== "undefined" && gpc() };
}

function readSent(today: string): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(SENT_KEY) ?? "null") as { day?: string; events?: string[] } | null;
    return new Set(raw?.day === today ? raw.events : []);
  } catch {
    return new Set();
  }
}

let sending = false;

async function sendMetrics() {
  const db = supabase();
  const state = getState();
  if (!db || !state || sending || !telemetryEnabled()) return;
  const today = localDateInZone(userTimeZone(state));
  const installed = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const sent = readSent(today);
  const pending = metricEventsFor(state, today, installed).filter((e) => !sent.has(e));
  if (pending.length === 0) return;
  sending = true;
  try {
    for (const event of pending) {
      const { error } = await db.rpc("record_metric", { p_event: event satisfies MetricEvent, p_day: today });
      if (error) break;
      sent.add(event);
      localStorage.setItem(SENT_KEY, JSON.stringify({ day: today, events: [...sent] }));
    }
  } catch {
    // Offline or blocked: try again on the next change or visit.
  } finally {
    sending = false;
  }
}

let errorsSent = 0;
const seen = new Set<string>();

export function reportError(input: { message: string; stack?: string; filename?: string }) {
  const db = supabase();
  if (!db || !telemetryEnabled() || errorsSent >= MAX_ERRORS_PER_PAGE) return;
  const report = buildErrorReport(input, window.location.origin, window.location.pathname);
  if (!report || seen.has(report.fingerprint)) return;
  seen.add(report.fingerprint);
  errorsSent++;
  void db
    .rpc("report_client_error", { p_fingerprint: report.fingerprint, p_message: report.message, p_source: report.source, p_route: report.route, p_release: RELEASE })
    .then(() => undefined, () => undefined);
}

let started = false;

/** Starts telemetry once per page. Safe to call repeatedly. */
export function startTelemetry() {
  if (started || typeof window === "undefined" || !supabase()) return;
  started = true;
  window.addEventListener("error", (e) => reportError({ message: e.message, stack: (e.error as Error | undefined)?.stack, filename: e.filename }));
  window.addEventListener("unhandledrejection", (e) => {
    const r = e.reason as unknown;
    if (r instanceof Error) reportError({ message: r.message, stack: r.stack });
  });
  let timer: number | undefined;
  const soon = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void sendMetrics(), 3000);
  };
  onLocalChange(soon);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && soon());
  window.addEventListener("online", soon);
  soon();
}
