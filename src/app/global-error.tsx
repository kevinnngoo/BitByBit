"use client";

import "./globals.css";
import { ErrorScreen } from "@/features/errors/error-screen";

/** Replaces the root layout when it fails, so it brings its own html and body. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-bg">
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
