"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Wordmark } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { SIGNUPS_OPEN } from "@/lib/signups";
import { startSync, useSyncStatus } from "@/sync/engine";
import { AccountCard } from "./account-card";

/**
 * Sign-in outside the app shell, so a device that has never set up BitByBit (a phone, say) can reach
 * the email form without going through guest setup first. After the link, the account is pulled before
 * the app decides whether setup is needed.
 */
export function SignInView() {
  const sync = useSyncStatus();
  useEffect(() => {
    startSync();
  }, []);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 px-5 py-6">
      <Link href="/" aria-label="BitByBit home" className="self-start">
        <Wordmark />
      </Link>
      <main className="flex flex-1 flex-col justify-center gap-6 pb-16">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">{sync.email ? "You're signed in" : "Sign in to BitByBit"}</h1>
          <p className="mt-2 text-muted">
            {sync.email ? "Your progress syncs to your account." : "Pick up your progress on this device."}
          </p>
        </div>
        <AccountCard />
        {sync.email ? (
          <ButtonLink href="/today" className="self-start">
            Open BitByBit
          </ButtonLink>
        ) : (
          <p className="text-sm text-muted">
            New here?{" "}
            <Link href="/start" className="font-medium text-accent underline-offset-4 hover:underline">
              Start as a guest
            </Link>
            . {SIGNUPS_OPEN ? "You can save your progress to an account later." : "Your progress stays on this device, and you can add it to an account if you're invited later."}
          </p>
        )}
      </main>
    </div>
  );
}
