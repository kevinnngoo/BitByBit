import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cloud features turn on only when both public env vars are set. Without
 * them BitByBit runs in guest mode and never contacts a server.
 * (The anon key is designed to be public; row-level security protects data.)
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const cloudConfigured = Boolean(URL && ANON_KEY);

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient | null {
  if (!cloudConfigured || typeof window === "undefined") return null;
  client ??= createClient(URL!, ANON_KEY!, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
