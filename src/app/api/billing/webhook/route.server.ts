import { errorResponse, handleWebhook } from "@/server/billing";

/** Stripe → BitByBit. Point a Stripe webhook endpoint at /api/billing/webhook. */
export async function POST(req: Request) {
  try {
    await handleWebhook(req);
    return Response.json({ received: true });
  } catch (e) {
    return errorResponse(e);
  }
}
