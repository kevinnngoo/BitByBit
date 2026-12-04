import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import type { BillingInterval } from "@/domain/plan";
import { entitlementFromSubscription, type SubscriptionLike } from "./entitlement-from-stripe";

/**
 * Server-only billing helpers, used by the /api/billing route handlers.
 * Everything is inert until the owner sets these server env vars:
 *   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_MONTHLY, STRIPE_PRICE_YEARLY,
 *   SUPABASE_SERVICE_ROLE_KEY (plus the public Supabase URL and anon key).
 * Use Stripe *test mode* keys (sk_test_…) until going live is approved.
 */

export class BillingError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const env = (name: string) => process.env[name] || undefined;

export function prices() {
  return { monthly: env("STRIPE_PRICE_MONTHLY"), yearly: env("STRIPE_PRICE_YEARLY") };
}

let stripeClient: Stripe | null = null;
export function stripe(): Stripe {
  const key = env("STRIPE_SECRET_KEY");
  if (!key) throw new BillingError("Payments aren't set up yet.", 503);
  stripeClient ??= new Stripe(key);
  return stripeClient;
}

/** Service-role client: bypasses RLS. Only ever used on the server. */
function admin(): SupabaseClient {
  const url = env("NEXT_PUBLIC_SUPABASE_URL");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new BillingError("Accounts aren't set up yet.", 503);
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Verify the caller's Supabase access token. Never trust a user id sent by the client. */
export async function requireUser(req: Request): Promise<{ id: string; email: string | undefined }> {
  const token = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!token) throw new BillingError("Sign in first.", 401);
  const { data, error } = await admin().auth.getUser(token);
  if (error || !data.user) throw new BillingError("Your session has expired. Sign in again.", 401);
  return { id: data.user.id, email: data.user.email };
}

async function existingEntitlement(userId: string) {
  const { data, error } = await admin()
    .from("entitlements")
    .select("plan, status, stripe_customer_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new BillingError("Couldn't read your plan. Please try again.", 500);
  return data as { plan: string; status: string; stripe_customer_id: string | null } | null;
}

function siteUrl(req: Request): string {
  return env("NEXT_PUBLIC_SITE_URL") ?? new URL(req.url).origin;
}

export async function createCheckout(req: Request, interval: BillingInterval): Promise<string> {
  const user = await requireUser(req);
  const price = prices()[interval];
  if (!price) throw new BillingError("That plan isn't available yet.", 503);
  const current = await existingEntitlement(user.id);
  if (current?.plan === "pro") throw new BillingError("You already have Pro. Manage it from your profile.", 409);

  const base = siteUrl(req);
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    client_reference_id: user.id,
    ...(current?.stripe_customer_id ? { customer: current.stripe_customer_id } : { customer_email: user.email }),
    subscription_data: { metadata: { user_id: user.id } },
    metadata: { user_id: user.id },
    allow_promotion_codes: true,
    success_url: `${base}/profile?checkout=success`,
    cancel_url: `${base}/pricing?checkout=cancelled`,
  });
  if (!session.url) throw new BillingError("Couldn't start checkout. Please try again.", 502);
  return session.url;
}

export async function createPortal(req: Request): Promise<string> {
  const user = await requireUser(req);
  const current = await existingEntitlement(user.id);
  if (!current?.stripe_customer_id) throw new BillingError("There's no subscription on this account yet.", 404);
  const session = await stripe().billingPortal.sessions.create({
    customer: current.stripe_customer_id,
    return_url: `${siteUrl(req)}/profile`,
  });
  return session.url;
}

async function saveSubscription(sub: SubscriptionLike, fallbackUserId?: string) {
  const row = entitlementFromSubscription(sub, prices(), new Date(), fallbackUserId);
  if (!row) return;
  const { error } = await admin().from("entitlements").upsert(row, { onConflict: "user_id" });
  if (error) throw new BillingError(`Couldn't save entitlement: ${error.message}`, 500);
}

/**
 * Verify and apply a Stripe webhook. Events can arrive late or out of order,
 * so we always re-fetch the subscription and store its *current* state.
 */
export async function handleWebhook(req: Request): Promise<void> {
  const secret = env("STRIPE_WEBHOOK_SECRET");
  if (!secret) throw new BillingError("Webhook secret not configured.", 503);
  const signature = req.headers.get("stripe-signature");
  if (!signature) throw new BillingError("Missing signature.", 400);
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(body, signature, secret);
  } catch {
    throw new BillingError("Invalid signature.", 400);
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode !== "subscription" || !session.subscription) return;
      const id = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
      const sub = await stripe().subscriptions.retrieve(id);
      await saveSubscription(sub as unknown as SubscriptionLike, session.client_reference_id ?? undefined);
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed": {
      const sub = await stripe().subscriptions.retrieve(event.data.object.id);
      await saveSubscription(sub as unknown as SubscriptionLike);
      return;
    }
    default:
      return; // Not needed for entitlements.
  }
}

/** Turn any error into a JSON response without leaking internals. */
export function errorResponse(e: unknown): Response {
  if (e instanceof BillingError) return Response.json({ error: e.message }, { status: e.status });
  console.error("[billing]", e);
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
