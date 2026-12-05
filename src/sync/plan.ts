"use client";

import { useSyncExternalStore } from "react";
import { isPro, type BillingInterval, type Entitlement } from "@/domain/plan";
import { cloudConfigured, supabase } from "./supabase";

/**
 * The signed-in user's plan. The source of truth is the `entitlements` table,
 * which only the Stripe webhook (service role) can write; users can read
 * their own row. A copy is cached so Pro keeps working offline.
 */

/** Payments are switched on only when the deploy sets this (and Stripe keys on the server). */
export const billingEnabled = cloudConfigured && process.env.NEXT_PUBLIC_BILLING_ENABLED === "1";

const CACHE_KEY = "bitbybit:entitlement";

interface PlanState {
  entitlement: Entitlement | null;
  userId: string | null;
}

let state: PlanState = { entitlement: null, userId: null };
let hydrated = false;
const listeners = new Set<() => void>();

function emit(next: PlanState) {
  state = next;
  try {
    if (next.entitlement && next.userId) localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    else localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
  for (const l of listeners) l();
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  // Without accounts nobody can hold a paid plan, so a cached value is ignored.
  if (!cloudConfigured) return;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) state = JSON.parse(raw) as PlanState;
  } catch {
    // ignore
  }
}

const EMPTY: PlanState = { entitlement: null, userId: null };

export interface PlanInfo {
  /** Whether Pro features are available: a paid plan, or everyone while billing is off (early access). */
  pro: boolean;
  /** Whether this user actually pays for Pro. */
  paid: boolean;
  /** True while paid plans haven't launched, so Pro features are free for everyone. */
  earlyAccess: boolean;
  entitlement: Entitlement | null;
}

export function usePlan(): PlanInfo {
  const s = useSyncExternalStore(
    (l) => {
      hydrate();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => {
      hydrate();
      return state;
    },
    () => EMPTY,
  );
  const paid = isPro(s.entitlement, new Date().toISOString());
  return { pro: paid || !billingEnabled, paid, earlyAccess: !billingEnabled, entitlement: s.entitlement };
}

/** Read the user's entitlement from the server. */
export async function refreshEntitlement(userId: string): Promise<void> {
  const db = supabase();
  if (!db) return;
  const { data, error } = await db
    .from("entitlements")
    .select("plan, status, current_period_end, cancel_at_period_end")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return; // keep the cached value (e.g. offline)
  emit({
    userId,
    entitlement: data
      ? { plan: data.plan, status: data.status, currentPeriodEnd: data.current_period_end, cancelAtPeriodEnd: data.cancel_at_period_end }
      : null,
  });
}

export function clearEntitlement() {
  emit(EMPTY);
}

async function billingRequest(path: string, body: unknown): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  const db = supabase();
  const session = db ? (await db.auth.getSession()).data.session : null;
  if (!session) return { ok: false, message: "Sign in first so your plan is attached to your account." };
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!res.ok || !json.url) return { ok: false, message: json.error ?? "Couldn't reach checkout. Please try again." };
    return { ok: true, url: json.url };
  } catch {
    return { ok: false, message: "You seem to be offline. Please try again." };
  }
}

/** Start Stripe Checkout for Pro. Redirects on success. */
export async function startCheckout(interval: BillingInterval) {
  const r = await billingRequest("/api/billing/checkout", { interval });
  if (r.ok) window.location.assign(r.url);
  return r;
}

/** Open the Stripe customer portal (cancel, change card, invoices). */
export async function openBillingPortal() {
  const r = await billingRequest("/api/billing/portal", {});
  if (r.ok) window.location.assign(r.url);
  return r;
}
