-- Tighten privileges flagged by the Supabase security advisor.
--
-- 1. feedback_rate_limit() is a trigger function. Triggers fire regardless of
--    EXECUTE privilege, so nobody needs to call it through the API.
-- 2. Feedback is insert-only for users. RLS already blocks updates and deletes
--    (no policies), but the default table grants are removed as well.
--
-- save_state() and delete_my_account() stay executable by signed-in users on
-- purpose: they are the app's write path and both check auth.uid().

revoke execute on function public.feedback_rate_limit() from public, anon, authenticated;

revoke update, delete on public.feedback from anon, authenticated;
revoke insert on public.feedback from anon;
