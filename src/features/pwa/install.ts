"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallState =
  | { kind: "installed" }
  | { kind: "prompt"; install: () => Promise<void> }
  | { kind: "ios" }
  | { kind: "unsupported" };

function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

/** Whether (and how) the app can be added to the home screen on this device. */
export function useInstall(): InstallState | null {
  const [state, setState] = useState<InstallState | null>(null);
  useEffect(() => {
    // Deferred so the initial client render matches the server render.
    const initial = setTimeout(() => setState(isStandalone() ? { kind: "installed" } : isIos() ? { kind: "ios" } : { kind: "unsupported" }), 0);
    function onPrompt(e: Event) {
      e.preventDefault();
      const evt = e as BeforeInstallPromptEvent;
      setState({
        kind: "prompt",
        install: async () => {
          await evt.prompt();
          const { outcome } = await evt.userChoice;
          if (outcome === "accepted") setState({ kind: "installed" });
        },
      });
    }
    const onInstalled = () => setState({ kind: "installed" });
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(initial);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return state;
}
