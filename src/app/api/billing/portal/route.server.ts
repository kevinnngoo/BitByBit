import { createPortal, errorResponse } from "@/server/billing";

/** POST with the user's Supabase token → { url } of the Stripe customer portal. */
export async function POST(req: Request) {
  try {
    return Response.json({ url: await createPortal(req) });
  } catch (e) {
    return errorResponse(e);
  }
}
