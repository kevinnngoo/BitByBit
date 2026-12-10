"use client";

import { ErrorScreen } from "@/features/errors/error-screen";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
