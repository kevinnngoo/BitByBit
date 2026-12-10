import type { Metadata } from "next";
import { Suspense } from "react";
import { HabitView } from "@/features/habit/habit-view";

export const metadata: Metadata = { title: "Habit" };

export default function HabitPage() {
  return (
    <Suspense fallback={null}>
      <HabitView />
    </Suspense>
  );
}
