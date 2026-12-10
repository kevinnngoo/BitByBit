"use client";

import { Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { settleCredit } from "@/domain/state";
import type { AppState } from "@/domain/types";
import { importBackup, type ImportCounts } from "@/storage/import";
import { dispatch, userTimeZone } from "@/store/app-store";

function describe(added: ImportCounts): string {
  const parts = [
    [added.habits, "habit"],
    [added.entries, "journal entry", "journal entries"],
    [added.sessions, "coding session"],
    [added.attempts, "challenge"],
  ]
    .filter(([n]) => (n as number) > 0)
    .map(([n, one, many]) => `${n} ${n === 1 ? one : (many ?? `${one}s`)}`);
  return parts.length ? `It adds ${parts.join(", ")}.` : "Everything in it is already on this device, though newer edits in it will still apply.";
}

/** Profile → Your data → Import a backup. Merges a file from "Export data" into this device. */
export function ImportBackup({ state }: { state: AppState }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ raw: string; summary: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function choose(file: File | undefined) {
    if (input.current) input.current.value = "";
    if (!file) return;
    const raw = await file.text();
    const preview = importBackup(state, raw, new Date().toISOString(), userTimeZone(state));
    if (!preview.ok) {
      setMessage(preview.message);
      return;
    }
    setMessage(null);
    setPending({ raw, summary: describe(preview.added) });
  }

  function confirm() {
    if (!pending) return;
    const raw = pending.raw;
    setPending(null);
    dispatch((s, ctx) => {
      const result = importBackup(s, raw, ctx.now, userTimeZone(s));
      return result.ok ? settleCredit(result.state, ctx) : s;
    });
    setMessage("Backup imported.");
  }

  return (
    <>
      <input ref={input} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void choose(e.target.files?.[0])} />
      <Button variant="secondary" onClick={() => input.current?.click()}>
        <Upload size={16} aria-hidden="true" /> Import a backup
      </Button>
      {message && (
        <p role="status" className="basis-full text-sm text-muted">
          {message}
        </p>
      )}
      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Import this backup?"
        description={`${pending?.summary ?? ""} Nothing on this device is removed, and anything you deleted after the backup stays deleted.`}
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPending(null)}>
            Cancel
          </Button>
          <Button onClick={confirm}>Import</Button>
        </div>
      </Dialog>
    </>
  );
}
