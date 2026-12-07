"use client";

import { useEffect } from "react";
import { startTelemetry } from "./telemetry";

/** Starts anonymous beta telemetry in production builds. Renders nothing. */
export function TelemetryBoot() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") startTelemetry();
  }, []);
  return null;
}
