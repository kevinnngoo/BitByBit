"use client";

import { Share, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { useInstall } from "./install";

/** Explains how to put BitByBit on the home screen. Hidden when already installed or not possible. */
export function InstallCard() {
  const install = useInstall();
  if (!install || install.kind === "installed" || install.kind === "unsupported") return null;
  return (
    <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[var(--radius-md)] bg-accent-soft text-accent">
          <Smartphone size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-[0.95rem] font-semibold text-ink">Add BitByBit to your home screen</h2>
          <p className="mt-0.5 text-sm text-muted">
            {install.kind === "ios" ? (
              <>
                In Safari, tap <Share size={14} className="inline align-[-2px]" aria-label="Share" /> then{" "}
                <span className="font-semibold text-ink">Add to Home Screen</span>. It opens full screen and works offline.
              </>
            ) : (
              "Opens full screen like an app and works offline. Your progress stays on this device."
            )}
          </p>
        </div>
      </div>
      {install.kind === "prompt" && (
        <Button className="w-full shrink-0 sm:w-auto" onClick={() => void install.install()}>
          Install app
        </Button>
      )}
    </Card>
  );
}
