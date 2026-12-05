import type { LocalDate } from "@/lib/dates";
import type { AppState } from "./types";

/**
 * Free vs Pro. The daily habit (challenge, habits, streaks, calendar, focus
 * timer) is always free: BitByBit's job is helping people stay consistent,
 * and that never sits behind a paywall. Pro adds depth.
 *
 * These rules are enforced in the client (the app is local-first). The
 * entitlement itself comes from the server (see `entitlements` in Supabase),
 * written only by the Stripe webhook.
 */
export const PLAN = {
  free: {
    /** Lessons, reviews and custom-mix sessions per local day. The daily challenge never counts. */
    practiceSessionsPerDay: 3,
  },
  prices: {
    monthly: { amount: 4.99, label: "$4.99", per: "month" },
    yearly: { amount: 39.99, label: "$39.99", per: "year", perMonth: "$3.33" },
  },
} as const;

export type BillingInterval = "monthly" | "yearly";

export interface Entitlement {
  plan: "free" | "pro";
  /** Stripe subscription status, e.g. active, trialing, past_due, canceled. */
  status: string;
  /** ISO instant the paid period ends. */
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd?: boolean;
}

const PAID_STATUSES = new Set(["active", "trialing", "past_due"]);

/** Pro while the subscription is in good standing and the paid period hasn't ended. */
export function isPro(ent: Entitlement | null | undefined, now: string): boolean {
  if (!ent || ent.plan !== "pro" || !PAID_STATUSES.has(ent.status)) return false;
  return !ent.currentPeriodEnd || ent.currentPeriodEnd > now;
}

/** Non-daily sessions started on `today`. */
export function practiceSessionsOn(state: AppState, today: LocalDate): number {
  return state.attempts.filter((a) => a.kind !== "daily" && a.date === today).length;
}

/** How many more practice sessions are allowed today (Infinity for Pro). */
export function practiceRemaining(state: AppState, today: LocalDate, pro: boolean): number {
  if (pro) return Infinity;
  return Math.max(0, PLAN.free.practiceSessionsPerDay - practiceSessionsOn(state, today));
}
