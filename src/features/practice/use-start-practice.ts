"use client";

import { useRouter } from "next/navigation";
import { startPractice } from "@/domain/state";
import { dispatch } from "@/store/app-store";

/** Starts a practice attempt and opens it in the challenge runner. */
export function useStartPractice() {
  const router = useRouter();
  return (mode: Parameters<typeof startPractice>[1]) => {
    let id: string | null = null;
    dispatch((s, ctx) => {
      const r = startPractice(s, mode, ctx);
      id = r.attemptId;
      return r.state;
    });
    if (id) router.push(`/challenge?attempt=${encodeURIComponent(id)}`);
  };
}
