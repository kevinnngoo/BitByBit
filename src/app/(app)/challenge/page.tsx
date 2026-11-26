import type { Metadata } from "next";
import { Suspense } from "react";
import { ChallengePage } from "@/features/challenge/challenge-runner";

export const metadata: Metadata = { title: "Challenge" };

export default function Page() {
  // useSearchParams needs a Suspense boundary so the static shell can prerender.
  return (
    <Suspense>
      <ChallengePage />
    </Suspense>
  );
}
