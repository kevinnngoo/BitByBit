"use client";

import { Download, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { STORAGE_KEY } from "@/storage/local";
import { reportError } from "../telemetry/telemetry";
import { isStaleBuildError } from "./recovery";
import { reloadForNewVersion } from "./stale-assets";

/** Saves this device's data exactly as stored, so a copy survives even if the app can't read it. */
function downloadData() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage unavailable.
  }
  if (!raw) return;
  const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `bitbybit-export-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Shown when a screen crashes. Progress lives in local storage, so nothing is lost by reloading. */
export function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  const stale = isStaleBuildError(error);

  useEffect(() => {
    if (stale && reloadForNewVersion()) return;
    if (error instanceof Error) reportError({ message: error.message, stack: error.stack });
  }, [error, stale]);

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 px-6 py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold text-ink">{stale ? "BitByBit was updated" : "This screen stopped working"}</h1>
        <p className="text-muted">
          {stale
            ? "Reload to get the latest version. Your progress is saved on this device."
            : "Your progress is saved on this device. Try again, or reload the app. If it keeps happening, download a copy of your data first."}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {!stale && (
          <Button onClick={() => retry()}>Try again</Button>
        )}
        <Button variant={stale ? "primary" : "secondary"} onClick={() => window.location.reload()}>
          <RotateCw size={16} aria-hidden="true" /> Reload app
        </Button>
        <Button variant="ghost" onClick={downloadData}>
          <Download size={16} aria-hidden="true" /> Download my data
        </Button>
      </div>
    </main>
  );
}
