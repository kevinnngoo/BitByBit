"use client";

import { useId } from "react";
import Link from "next/link";
import { cloudConfigured } from "@/sync/supabase";
import { setTelemetryEnabled, useTelemetrySetting } from "./telemetry";

/** Opt-out for anonymous usage counts and error reports. */
export function UsageSharing() {
  const { enabled, blockedByBrowser } = useTelemetrySetting();
  const id = useId();
  if (!cloudConfigured) return null;
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        className="mt-1 size-4 accent-[var(--accent-fill)]"
        checked={enabled}
        disabled={blockedByBrowser}
        onChange={(e) => setTelemetryEnabled(e.target.checked)}
      />
      <label htmlFor={id} className="text-sm">
        <span className="font-semibold">Share anonymous usage counts and error reports</span>
        <span className="mt-0.5 block text-muted">
          {blockedByBrowser
            ? "Off because your browser sends Global Privacy Control."
            : "Daily totals like “challenges finished” and crash details with personal info removed. No ids, answers or notes."}{" "}
          <Link href="/privacy" className="underline hover:text-ink">
            Details
          </Link>
        </span>
      </label>
    </div>
  );
}
