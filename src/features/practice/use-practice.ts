"use client";

import { useRouter } from "next/navigation";
import { practiceRemaining } from "@/domain/plan";
import { startPractice } from "@/domain/state";
import type { AppState } from "@/domain/types";
import type { LocalDate } from "@/lib/dates";
import { dispatch } from "@/store/app-store";
import { usePlan } from "@/sync/plan";

export type PracticeMode = Parameters<typeof startPractice>[1];

/** Starts lessons, reviews and custom practice, respecting the free plan's daily limit. */
export function usePracticeStarter(state: AppState, today: LocalDate) {
  const router = useRouter();
  const plan = usePlan();
  const remaining = practiceRemaining(state, today, plan.pro);

  function start(mode: PracticeMode) {
    if (remaining <= 0) {
      router.push("/pricing?reason=practice-limit");
      return;
    }
    let id: string | null = null;
    dispatch((s, ctx) => {
      const r = startPractice(s, mode, ctx);
      id = r.attemptId;
      return r.state;
    });
    if (id) router.push(`/challenge?attempt=${encodeURIComponent(id)}`);
  }

  return { start, remaining, plan };
}
