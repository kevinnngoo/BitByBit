"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { startSync } from "@/sync/engine";
import { supabase } from "@/sync/supabase";

/** Landing page for magic links. supabase-js exchanges the code in the URL for a session. */
export function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const db = supabase();
    const fail = (message: string) => void Promise.resolve().then(() => setError(message));
    if (!db) {
      fail("Accounts aren't enabled on this site.");
      return;
    }
    const desc = new URLSearchParams(window.location.search).get("error_description");
    if (desc) {
      fail(desc);
      return;
    }
    startSync();
    const { data } = db.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace("/profile");
    });
    void db.auth.getSession().then(({ data: d }) => {
      if (d.session) router.replace("/profile");
    });
    const timeout = window.setTimeout(() => setError("This sign-in link is invalid or has expired."), 10_000);
    return () => {
      data.subscription.unsubscribe();
      window.clearTimeout(timeout);
    };
  }, [router]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-5 text-center">
      <Wordmark />
      {error ? (
        <>
          <p className="text-muted">{error}</p>
          <ButtonLink href="/profile">Back to BitByBit</ButtonLink>
        </>
      ) : (
        <p className="text-muted" role="status">
          Signing you in…
        </p>
      )}
    </div>
  );
}
