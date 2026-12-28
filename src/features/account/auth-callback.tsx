"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand/logo";
import { Button, ButtonLink } from "@/components/ui/button";
import { startSync } from "@/sync/engine";
import { supabase } from "@/sync/supabase";

const BAD_LINK = "This sign-in link is invalid or has expired.";

type LinkParams = { failed: boolean; tokens: { access_token: string; refresh_token: string } | null };
type View = { step: "working" } | { step: "error"; message: string } | { step: "confirm"; email: string; tokens: NonNullable<LinkParams["tokens"]> };

/**
 * Read the link once and remove its tokens from the address bar. This happens before the auth client
 * exists, so nothing else acts on them.
 */
function takeLinkParams(): LinkParams {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const access = hash.get("access_token");
  const refresh = hash.get("refresh_token");
  if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return {
    failed: query.has("error_description") || hash.has("error_description"),
    tokens: access && refresh ? { access_token: access, refresh_token: refresh } : null,
  };
}

/**
 * Landing page for sign-in links. Two kinds arrive here:
 * - Links the person asked for in this browser (PKCE). They only work with a secret stored here, so
 *   someone else's link can't, and supabase-js completes them by itself.
 * - Dashboard invites, which carry the session itself. Anyone with an account could build one of
 *   those for their own account, so we show whose it is and wait for a yes.
 */
export function AuthCallback() {
  const router = useRouter();
  const link = useRef<LinkParams | null>(null);
  const [view, setView] = useState<View>({ step: "working" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const show = (next: View) => {
      if (active) setView(next);
    };
    const fail = (message: string) => void Promise.resolve().then(() => show({ step: "error", message }));

    link.current ??= takeLinkParams();
    const { failed, tokens } = link.current;
    const db = supabase();
    if (!db) fail("Accounts aren't enabled on this site.");
    // Our own words, never the link's: its text could say anything.
    else if (failed) fail(BAD_LINK);
    else if (tokens) {
      // Ask the auth server who this is. Text inside the link could claim to be anyone.
      void db.auth.getUser(tokens.access_token).then(
        ({ data }) => (data.user ? show({ step: "confirm", email: data.user.email ?? "an account with no email", tokens }) : fail(BAD_LINK)),
        () => fail(BAD_LINK),
      );
    } else {
      startSync();
      const { data } = db.auth.onAuthStateChange((_event, session) => {
        if (session) router.replace("/profile");
      });
      void db.auth.getSession().then(({ data: d }) => {
        if (d.session) router.replace("/profile");
      });
      const timeout = window.setTimeout(() => show({ step: "error", message: BAD_LINK }), 10_000);
      return () => {
        active = false;
        data.subscription.unsubscribe();
        window.clearTimeout(timeout);
      };
    }
    return () => {
      active = false;
    };
  }, [router]);

  async function accept(tokens: NonNullable<LinkParams["tokens"]>) {
    setBusy(true);
    startSync();
    const result = await supabase()!
      .auth.setSession(tokens)
      .catch(() => ({ error: true }));
    if (result.error) setView({ step: "error", message: BAD_LINK });
    else router.replace("/profile");
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-5 text-center">
      <Wordmark />
      {view.step === "error" && (
        <>
          <p className="text-muted">{view.message}</p>
          <ButtonLink href="/profile">Back to BitByBit</ButtonLink>
        </>
      )}
      {view.step === "working" && (
        <p className="text-muted" role="status">
          Signing you in…
        </p>
      )}
      {view.step === "confirm" && (
        <>
          <h1 className="font-display text-2xl font-bold tracking-tight">Is this your account?</h1>
          <p className="text-muted">
            This link signs you in as <strong className="wrap-anywhere text-ink">{view.email}</strong>. Only continue if that&apos;s your email address.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button disabled={busy} onClick={() => void accept(view.tokens)}>
              Yes, sign in
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => router.replace("/today")}>
              No, that&apos;s not me
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
