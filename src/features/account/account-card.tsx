"use client";

import { Cloud, CloudOff, LogOut, Mail, RefreshCw, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Card, Pill, inputClass } from "@/components/ui/primitives";
import { cn } from "@/lib/cn";
import { SIGNUPS_OPEN } from "@/lib/signups";
import { confirmClaim, declineClaim, deleteAccount, sendMagicLink, signOut, submitFeedback, useSyncStatus } from "@/sync/engine";

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;

export function AccountCard() {
  const sync = useSyncStatus();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const emailId = useId();

  if (sync.phase === "disabled") {
    return (
      <Card className="flex items-start gap-3">
        <CloudOff size={20} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
        <div>
          <p className="font-semibold">Sync across devices is coming soon</p>
          <p className="mt-1 text-sm text-muted">For now, your progress is saved in this browser. Export a copy from Your data below anytime.</p>
        </div>
      </Card>
    );
  }

  if (sync.claim) return <ClaimCard email={sync.claim.email} />;

  if (!sync.email) {
    return (
      <Card>
        <p className="flex items-center gap-2 font-semibold">
          <Cloud size={18} aria-hidden="true" /> Save your progress to an account
        </p>
        <p className="mt-1 text-sm text-muted">
          {SIGNUPS_OPEN ? "Sign in with a link sent to your email. No password." : "Accounts are invite-only during the beta. If you've been invited, enter that email for a sign-in link. No password."} Progress on this device is added only if you say so.
        </p>
        {sent ? (
          <p className="mt-4 rounded-lg bg-accent-soft px-3 py-2.5 text-sm text-ink" role="status">
            Check <strong>{email}</strong> for a sign-in link. You can close this tab after clicking it.
          </p>
        ) : (
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError(null);
              const r = await sendMagicLink(email.trim());
              setBusy(false);
              if (r.ok) setSent(true);
              else setError(r.message);
            }}
          >
            <label htmlFor={emailId} className="sr-only">
              Email
            </label>
            <input id={emailId} type="email" required autoComplete="email" placeholder="you@example.com" className={cn(inputClass, "sm:max-w-xs")} value={email} onChange={(e) => setEmail(e.target.value)} />
            <Button type="submit" disabled={busy}>
              <Mail size={16} aria-hidden="true" /> {busy ? "Sending…" : "Email me a link"}
            </Button>
          </form>
        )}
        {error && (
          <p className="mt-2 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </Card>
    );
  }

  const label: Record<string, { text: string; tone: "accent" | "neutral" | "warning" }> = {
    synced: { text: "Synced", tone: "accent" },
    syncing: { text: "Syncing…", tone: "neutral" },
    offline: { text: "Offline: will sync later", tone: "warning" },
    error: { text: "Sync paused", tone: "warning" },
    "signed-out": { text: "Signed out", tone: "neutral" },
  };
  const l = label[sync.phase] ?? label.syncing;

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Signed in as</p>
          <p className="font-semibold">{sync.email}</p>
        </div>
        <Pill tone={l.tone}>
          {sync.phase === "syncing" && <RefreshCw size={12} className="animate-spin" aria-hidden="true" />}
          {l.text}
        </Pill>
      </div>
      {sync.error && <p className="text-sm text-muted">{sync.error}</p>}
      {sync.notice && <p className="text-sm text-muted">{sync.notice}</p>}
      {sync.lastSyncedAt && sync.phase === "synced" && (
        <p className="text-xs text-faint">Last synced {new Date(sync.lastSyncedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setSignOutOpen(true)}>
          <LogOut size={16} aria-hidden="true" /> Sign out
        </Button>
        <Button variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => setDeleteOpen(true)}>
          <Trash2 size={16} aria-hidden="true" /> Delete account
        </Button>
      </div>

      <Dialog open={signOutOpen} onClose={() => setSignOutOpen(false)} title="Sign out?" description="Your progress stays in your account. This device's copy is removed, which keeps shared computers private.">
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setSignOutOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              setSignOutOpen(false);
              await signOut();
            }}
          >
            Sign out
          </Button>
        </div>
      </Dialog>

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        description="This permanently deletes your account and all synced progress, and clears this device. It can't be undone. Export your data first if you want a copy."
      >
        {error && (
          <p className="mb-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await deleteAccount();
              setBusy(false);
              if (r.ok) setDeleteOpen(false);
              else setError(r.message);
            }}
          >
            Delete permanently
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}

/** Asked before guest progress joins an account, whichever way the session arrived. */
function ClaimCard({ email }: { email?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      <p className="flex items-center gap-2 font-semibold">
        <Cloud size={18} aria-hidden="true" /> Add this device&apos;s progress to your account?
      </p>
      <p className="mt-1 text-sm text-muted">
        You&apos;re signing in as <strong className="wrap-anywhere text-ink">{email ?? "an account with no email"}</strong>. Your habits, answers and journal notes on this
        device will be saved to that account. Only continue if it&apos;s yours.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button disabled={busy} onClick={confirmClaim}>
          Add my progress
        </Button>
        <Button
          variant="secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await declineClaim();
          }}
        >
          Not my account
        </Button>
      </div>
      <p className="mt-3 text-xs text-faint">If you choose &ldquo;Not my account&rdquo;, you&apos;ll be signed out and your progress stays on this device.</p>
    </Card>
  );
}

export function FeedbackCard() {
  const sync = useSyncStatus();
  const [kind, setKind] = useState<"bug" | "idea" | "question" | "other">("idea");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ids = { kind: useId(), message: useId() };
  const signedIn = !!sync.email;
  const online = sync.phase !== "disabled";

  return (
    <Card>
      <p className="font-semibold">Send feedback</p>
      <p className="mt-1 text-sm text-muted">Bugs, ideas, confusing questions: it all helps shape what gets built next.</p>
      {!online && !SUPPORT_EMAIL ? (
        <p className="mt-3 text-sm text-muted">Feedback isn&apos;t available on this copy of the site.</p>
      ) : (
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!message.trim()) return;
            if (!online) {
              window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`BitByBit ${kind}`)}&body=${encodeURIComponent(message)}`;
              return;
            }
            setBusy(true);
            const r = await submitFeedback({ kind, message: message.trim() });
            setBusy(false);
            setResult(r.ok ? "Thanks! Your feedback was sent." : r.message);
            if (r.ok) setMessage("");
          }}
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.kind} className="text-sm font-semibold">
              Type
            </label>
            <select id={ids.kind} className={cn(inputClass, "max-w-xs")} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
              <option value="idea">Idea</option>
              <option value="bug">Bug</option>
              <option value="question">Question</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.message} className="text-sm font-semibold">
              Message
            </label>
            <textarea id={ids.message} required maxLength={2000} className={cn(inputClass, "h-24 resize-none py-2")} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          {online && !signedIn && (
            <p className="text-xs text-faint">You&apos;re a guest, so this is sent without your name and we can&apos;t reply. Please leave out personal details.</p>
          )}
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={busy || !message.trim()}>
              {online ? (busy ? "Sending…" : "Send") : "Open email"}
            </Button>
            {result && (
              <span className="text-sm text-muted" role="status">
                {result}
              </span>
            )}
          </div>
        </form>
      )}
    </Card>
  );
}
