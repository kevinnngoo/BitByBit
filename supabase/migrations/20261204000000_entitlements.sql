-- BitByBit Pro entitlements.
--
-- One row per user who has ever started checkout. Only the Stripe webhook
-- (running with the service role, which bypasses RLS) writes this table.
-- Users can read their own row so the app knows whether Pro is active.

create table public.entitlements (
  user_id                uuid primary key references auth.users (id) on delete cascade,
  plan                   text not null default 'free' check (plan in ('free', 'pro')),
  -- Stripe subscription status: active, trialing, past_due, canceled, incomplete, ...
  status                 text not null default 'none' check (char_length(status) <= 40),
  billing_interval       text check (billing_interval in ('monthly', 'yearly')),
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  stripe_customer_id     text unique,
  stripe_subscription_id text unique,
  updated_at             timestamptz not null default now()
);

alter table public.entitlements enable row level security;

create policy "Users can read their own entitlement"
  on public.entitlements for select
  to authenticated
  using (user_id = (select auth.uid()));

-- No write policies, and no write grants: users can never grant themselves Pro.
revoke insert, update, delete on public.entitlements from anon, authenticated;

-- Deleting an account must not leave a subscription billing in the background:
-- refuse while a paid plan is still active, so the user cancels in the billing
-- portal first (the app explains this).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if exists (
    select 1 from public.entitlements
     where user_id = auth.uid()
       and plan = 'pro'
       and status in ('active', 'trialing', 'past_due')
       and not cancel_at_period_end
  ) then
    raise exception 'active subscription: cancel it before deleting your account' using errcode = 'P0001', hint = 'subscription_active';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
