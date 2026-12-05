import { describe, expect, it } from "vitest";
import { entitlementFromSubscription, type SubscriptionLike } from "./entitlement-from-stripe";

const prices = { monthly: "price_m", yearly: "price_y" };
const now = new Date("2026-12-04T12:00:00Z");

function sub(overrides: Partial<SubscriptionLike> = {}): SubscriptionLike {
  return {
    id: "sub_1",
    status: "active",
    customer: "cus_1",
    cancel_at_period_end: false,
    metadata: { user_id: "user-1" },
    items: { data: [{ current_period_end: 1_800_000_000, price: { id: "price_y" } }] },
    ...overrides,
  };
}

describe("entitlementFromSubscription", () => {
  it("grants Pro for an active subscription and records the period and interval", () => {
    const row = entitlementFromSubscription(sub(), prices, now)!;
    expect(row).toMatchObject({
      user_id: "user-1",
      plan: "pro",
      status: "active",
      billing_interval: "yearly",
      current_period_end: new Date(1_800_000_000_000).toISOString(),
      stripe_customer_id: "cus_1",
      stripe_subscription_id: "sub_1",
    });
  });

  it("keeps Pro through a failed renewal (past_due) and removes it when canceled or unpaid", () => {
    expect(entitlementFromSubscription(sub({ status: "past_due" }), prices, now)!.plan).toBe("pro");
    expect(entitlementFromSubscription(sub({ status: "canceled" }), prices, now)!.plan).toBe("free");
    expect(entitlementFromSubscription(sub({ status: "unpaid" }), prices, now)!.plan).toBe("free");
    expect(entitlementFromSubscription(sub({ status: "incomplete" }), prices, now)!.plan).toBe("free");
  });

  it("falls back to the checkout's user id and refuses subscriptions it can't attribute", () => {
    expect(entitlementFromSubscription(sub({ metadata: {} }), prices, now, "user-2")!.user_id).toBe("user-2");
    expect(entitlementFromSubscription(sub({ metadata: null }), prices, now)).toBeNull();
  });

  it("handles expanded customers and monthly prices", () => {
    const row = entitlementFromSubscription(sub({ customer: { id: "cus_9" }, items: { data: [{ price: { id: "price_m" } }] } }), prices, now)!;
    expect(row.stripe_customer_id).toBe("cus_9");
    expect(row.billing_interval).toBe("monthly");
    expect(row.current_period_end).toBeNull();
  });
});
