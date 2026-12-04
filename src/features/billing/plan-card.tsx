"use client";

import { Sparkles } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, Pill } from "@/components/ui/primitives";
import { formatDate } from "@/lib/dates";
import { refreshPlan } from "@/sync/engine";
import { billingEnabled, openBillingPortal, usePlan } from "@/sync/plan";

/** Plan status on Profile: upgrade, or manage an existing subscription. */
export function PlanCard() {
  const plan = usePlan();
  const params = useSearchParams();
  const justPaid = params.get("checkout") === "success";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stripe's webhook can land a moment after the redirect back here, so check a few times.
  useEffect(() => {
    if (!justPaid || plan.paid) return;
    refreshPlan();
    const t = window.setInterval(refreshPlan, 3000);
    const stop = window.setTimeout(() => window.clearInterval(t), 30_000);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(stop);
    };
  }, [justPaid, plan.paid]);

  const ent = plan.entitlement;
  const periodEnd = ent?.currentPeriodEnd ? formatDate(ent.currentPeriodEnd.slice(0, 10), { month: "long", day: "numeric", year: "numeric" }) : null;

  return (
    <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-md)] bg-xp-soft text-xp">
          <Sparkles size={20} aria-hidden="true" />
        </span>
        <div>
          <p className="flex items-center gap-2 font-display text-[0.95rem] font-semibold text-ink">
            {plan.paid ? "BitByBit Pro" : plan.earlyAccess ? "Early access" : "Free plan"}
            {plan.paid && <Pill tone="accent">Active</Pill>}
            {ent?.status === "past_due" && <Pill tone="warning">Payment issue</Pill>}
          </p>
          <p className="mt-0.5 text-sm text-muted" role="status">
            {plan.paid
              ? ent?.cancelAtPeriodEnd
                ? `Pro ends on ${periodEnd}. You won't be charged again.`
                : ent?.status === "past_due"
                  ? "Your last payment didn't go through. Update your card in Manage billing to keep Pro."
                  : periodEnd
                    ? `Renews on ${periodEnd}. Thanks for supporting BitByBit.`
                    : "Thanks for supporting BitByBit."
              : justPaid
                ? "Payment received. Activating Pro… this takes a few seconds."
                : plan.earlyAccess
                  ? "Every Pro feature is free while BitByBit is in early access."
                  : "Every language, unlimited practice, and insights with Pro."}
          </p>
          {error && (
            <p className="mt-1 text-sm text-danger" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
      {billingEnabled &&
        (plan.paid || ent ? (
          <Button
            variant="secondary"
            className="w-full shrink-0 sm:w-auto"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              const r = await openBillingPortal();
              if (!r.ok) {
                setError(r.message);
                setBusy(false);
              }
            }}
          >
            Manage billing
          </Button>
        ) : (
          <ButtonLink href="/pricing" className="w-full shrink-0 sm:w-auto">
            See Pro
          </ButtonLink>
        ))}
    </Card>
  );
}
