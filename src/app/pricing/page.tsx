import type { Metadata } from "next";
import { Suspense } from "react";
import { PricingView } from "@/features/billing/pricing-view";

export const metadata: Metadata = {
  title: "Pricing",
  description: "BitByBit is free for the daily habit. Pro adds every language, unlimited practice, and detailed insights.",
};

export default function PricingPage() {
  return (
    <Suspense>
      <PricingView />
    </Suspense>
  );
}
