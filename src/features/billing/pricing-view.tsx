"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "@/components/brand/logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { Pill } from "@/components/ui/primitives";
import { LANGUAGE_LIST } from "@/content/languages";
import { PLAN, type BillingInterval } from "@/domain/plan";
import { cn } from "@/lib/cn";
import { SIGNUPS_OPEN } from "@/lib/signups";
import { useSyncStatus } from "@/sync/engine";
import { billingEnabled, openBillingPortal, startCheckout, usePlan } from "@/sync/plan";

const FREE_FEATURES = [
  "Daily 5-question challenge, every day",
  "Habits, schedule-aware streaks and the Bit Calendar",
  "Focus timer and coding session log",
  "The full learning path in one language (switch once a week)",
  `${PLAN.free.practiceSessionsPerDay} practice lessons or reviews a day`,
  SIGNUPS_OPEN ? "Sync across devices with a free account" : "Sync across devices with a free account (invite-only during the beta)",
];

const PRO_FEATURES = [
  `Every language: ${LANGUAGE_LIST.map((l) => l.name).join(", ")}, and new ones as they launch`,
  "Switch between language paths any time",
  "Unlimited lessons, mistake reviews and custom practice",
  "Insights: accuracy by language and your weakest topics",
  "Support an independent, ad-free app",
];

export function PricingView() {
  const params = useSearchParams();
  const sync = useSyncStatus();
  const plan = usePlan();
  const [interval, setBillingInterval] = useState<BillingInterval>("yearly");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reason = params.get("reason");
  const cancelled = params.get("checkout") === "cancelled";
  const price = PLAN.prices[interval];

  async function upgrade() {
    setBusy(true);
    setError(null);
    const r = await startCheckout(interval);
    if (!r.ok) {
      setError(r.message);
      setBusy(false);
    }
  }

  async function manage() {
    setBusy(true);
    const r = await openBillingPortal();
    if (!r.ok) {
      setError(r.message);
      setBusy(false);
    }
  }

  let cta: React.ReactNode;
  if (!billingEnabled) {
    cta = (
      <p className="rounded-[var(--radius-md)] bg-accent-soft px-3 py-2.5 text-sm text-ink">
        Paid plans aren&apos;t live yet. During early access, every Pro feature is free.
      </p>
    );
  } else if (plan.paid) {
    cta = (
      <Button size="lg" variant="secondary" className="w-full" disabled={busy} onClick={manage}>
        Manage your subscription
      </Button>
    );
  } else if (!sync.email) {
    cta = (
      <ButtonLink href="/profile?upgrade=1" size="lg" className="w-full">
        Sign in to upgrade
      </ButtonLink>
    );
  } else {
    cta = (
      <Button size="lg" className="w-full" disabled={busy} onClick={upgrade}>
        {busy ? "Opening checkout…" : `Get Pro for ${price.label}/${price.per}`}
      </Button>
    );
  }

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Link href="/" aria-label="BitByBit home">
          <Wordmark />
        </Link>
        <ButtonLink href="/today" variant="ghost" size="sm">
          <ArrowLeft size={16} aria-hidden="true" /> Back to the app
        </ButtonLink>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20 pt-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-accent">Pricing</p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">The habit is free. Pro adds depth.</h1>
          <p className="mt-4 text-lg text-muted">
            Showing up every day should never cost money, so the daily challenge and everything that tracks your consistency stay free. Pro is for
            when you want to go further.
          </p>
        </div>

        {(reason === "practice-limit" || cancelled) && (
          <p className="mx-auto mt-8 max-w-2xl rounded-[var(--radius-md)] border border-line bg-surface px-4 py-3 text-center text-sm text-ink" role="status">
            {cancelled
              ? "Checkout was cancelled. You haven't been charged."
              : `You've used today's ${PLAN.free.practiceSessionsPerDay} free practice sessions. They reset tomorrow, and your daily challenge is still waiting.`}
          </p>
        )}

        <div className="mt-10 flex justify-center">
          <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-full border border-line bg-surface p-1">
            {(["monthly", "yearly"] as const).map((i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={interval === i}
                onClick={() => setBillingInterval(i)}
                className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", interval === i ? "bg-accent-fill text-accent-ink" : "text-muted hover:text-ink")}
              >
                {i === "monthly" ? "Monthly" : "Yearly · save 33%"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <section aria-labelledby="free-title" className="flex flex-col rounded-[var(--radius-xl)] border border-line bg-surface p-6">
            <h2 id="free-title" className="font-display text-xl font-semibold">
              Free
            </h2>
            <p className="mt-2">
              <span className="font-display text-4xl font-bold">$0</span>
              <span className="text-muted"> forever</span>
            </p>
            <FeatureList items={FREE_FEATURES} />
            <ButtonLink href="/start" variant="secondary" size="lg" className="mt-auto w-full">
              Start free
            </ButtonLink>
          </section>

          <section aria-labelledby="pro-title" className="flex flex-col rounded-[var(--radius-xl)] border-2 border-accent bg-surface p-6 shadow-md">
            <div className="flex items-center justify-between">
              <h2 id="pro-title" className="font-display text-xl font-semibold">
                Pro
              </h2>
              {plan.paid ? <Pill tone="accent">Your plan</Pill> : <Pill tone="xp">Most depth</Pill>}
            </div>
            <p className="mt-2">
              <span className="font-display text-4xl font-bold">{price.label}</span>
              <span className="text-muted"> / {price.per}</span>
            </p>
            <p className="mt-1 h-5 text-sm text-muted">{interval === "yearly" ? `That's ${PLAN.prices.yearly.perMonth} a month, billed yearly.` : "Billed monthly. Cancel any time."}</p>
            <FeatureList items={PRO_FEATURES} />
            <div className="mt-auto">{cta}</div>
            {error && (
              <p className="mt-2 text-sm text-danger" role="alert">
                {error}
              </p>
            )}
          </section>
        </div>

        <dl className="mx-auto mt-14 flex max-w-2xl flex-col gap-5 text-sm">
          <div>
            <dt className="font-semibold text-ink">Can I cancel?</dt>
            <dd className="mt-1 text-muted">Yes, any time from Profile → Manage billing. You keep Pro until the end of the period you paid for.</dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">What happens to my progress if I stop paying?</dt>
            <dd className="mt-1 text-muted">
              Nothing is deleted. Your streaks, calendar and progress in every language stay. You just go back to one active language and the free practice limit.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-ink">How is payment handled?</dt>
            <dd className="mt-1 text-muted">Securely by Stripe. BitByBit never sees or stores your card details.</dd>
          </div>
        </dl>
      </main>
    </div>
  );
}

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="mb-6 mt-6 flex flex-col gap-2.5">
      {items.map((f) => (
        <li key={f} className="flex items-start gap-2.5 text-[0.95rem] text-ink">
          <Check size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
          {f}
        </li>
      ))}
    </ul>
  );
}
