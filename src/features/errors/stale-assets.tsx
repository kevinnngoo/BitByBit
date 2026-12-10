"use client";

import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { RELOAD_KEY, shouldReloadForStaleBuild } from "./recovery";

/** The app's own build files: after a deploy, an old tab can ask for ones that no longer exist. */
export function isAppCodeUrl(url: string, origin: string): boolean {
  try {
    const u = new URL(url);
    return u.origin === origin && u.pathname.startsWith("/_next/static/") && /\.(js|css)$/.test(u.pathname);
  } catch {
    return false;
  }
}

/** Reload once (guarded against loops) when it's safe to fetch the new version. */
export function reloadForNewVersion(): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) return false;
  let last: number | null = null;
  try {
    const v = Number(sessionStorage.getItem(RELOAD_KEY));
    last = Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return false; // Without storage we can't guard against a reload loop.
  }
  if (!shouldReloadForStaleBuild(last, Date.now())) return false;
  try {
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/**
 * Next's chunk loader can leave a navigation waiting forever when a code file is missing (the old page
 * is hidden and nothing reaches an error boundary). The failed <script>/<link> still fires an error event,
 * so watch for those and load the new version.
 */
export function StaleAssetRecovery() {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const onError = (e: Event) => {
      const el = e.target;
      // Only code the page needs now: a failed preload/prefetch hint isn't worth interrupting someone for.
      const url = el instanceof HTMLScriptElement ? el.src : el instanceof HTMLLinkElement && el.rel === "stylesheet" ? el.href : "";
      if (!url || !isAppCodeUrl(url, window.location.origin)) return;
      // Already reloaded a moment ago (or offline): show a way out rather than a blank screen.
      if (!reloadForNewVersion()) setStuck(true);
    };
    window.addEventListener("error", onError, true);
    return () => window.removeEventListener("error", onError, true);
  }, []);
  if (!stuck) return null;
  return (
    <div role="alert" className="fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm text-ink">
      <span>Part of BitByBit couldn&apos;t load. Check your connection, then reload. Your progress is saved on this device.</span>
      <Button size="sm" onClick={() => window.location.reload()}>
        <RotateCw size={14} aria-hidden="true" /> Reload
      </Button>
    </div>
  );
}
