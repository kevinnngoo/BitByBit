/**
 * NEXT_PUBLIC_SIGNUPS_OPEN=1 lets anyone create an account. Supabase's "Allow new users to sign up"
 * setting is what enforces it; this only keeps what the app says in step.
 */
export const SIGNUPS_OPEN = process.env.NEXT_PUBLIC_SIGNUPS_OPEN === "1";
