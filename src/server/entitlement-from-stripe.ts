import type { BillingInterval } from "@/domain/plan";

/**
 * Pure mapping from a Stripe subscription to an `entitlements` row. Kept free
 * of the Stripe SDK so it can be unit tested with plain objects.
 */

/** The parts of a Stripe subscription we read. */
export interface SubscriptionLike {
  id: string;
  status: string;
  customer: string | { id: string };
  cancel_at_period_end: boolean;
  metadata: Record<string, string> | null;
  items: { data: { current_period_end?: number; price: { id: string } }[] };
}

export interface EntitlementRow {
  user_id: string;
  plan: "free" | "pro";
  status: string;
  billing_interval: BillingInterval | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  updated_at: string;
}

const PRO_STATUSES = new Set(["active", "trialing", "past_due"]);

export function entitlementFromSubscription(
  sub: SubscriptionLike,
  prices: { monthly?: string; yearly?: string },
  now: Date,
  /** Used when the subscription has no user_id metadata (e.g. created from the checkout session). */
  fallbackUserId?: string,
): EntitlementRow | null {
  const userId = sub.metadata?.user_id || fallbackUserId;
  if (!userId) return null;
  const periodEnds = sub.items.data.map((i) => i.current_period_end).filter((n): n is number => typeof n === "number");
  const priceIds = sub.items.data.map((i) => i.price.id);
  const interval: BillingInterval | null = priceIds.includes(prices.yearly ?? "\0")
    ? "yearly"
    : priceIds.includes(prices.monthly ?? "\0")
      ? "monthly"
      : null;
  return {
    user_id: userId,
    plan: PRO_STATUSES.has(sub.status) ? "pro" : "free",
    status: sub.status,
    billing_interval: interval,
    current_period_end: periodEnds.length ? new Date(Math.min(...periodEnds) * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end,
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
    stripe_subscription_id: sub.id,
    updated_at: now.toISOString(),
  };
}
