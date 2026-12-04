import { createCheckout, errorResponse } from "@/server/billing";

/** POST { interval: "monthly" | "yearly" } with the user's Supabase token → { url } of Stripe Checkout. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { interval?: unknown };
    const interval = body.interval === "yearly" ? "yearly" : body.interval === "monthly" ? "monthly" : null;
    if (!interval) return Response.json({ error: "Choose monthly or yearly." }, { status: 400 });
    return Response.json({ url: await createCheckout(req, interval) });
  } catch (e) {
    return errorResponse(e);
  }
}
