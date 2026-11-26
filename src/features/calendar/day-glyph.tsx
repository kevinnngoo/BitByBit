import type { DayState } from "@/domain/progress";
import { cn } from "@/lib/cn";

/**
 * One habit-day as a bit. Shape carries meaning, not just color:
 * full = solid square, minimum = square with a filled lower half,
 * missed = hollow with a slash, pending = hollow, rest = small dot.
 */
export function DayGlyph({ state, size = 14, className }: { state: DayState | "future"; size?: number; className?: string }) {
  const s = size;
  return (
    <svg width={s} height={s} viewBox="0 0 14 14" aria-hidden="true" className={cn("shrink-0", className)}>
      {state === "full" && <rect x="0" y="0" width="14" height="14" rx="3" fill="var(--accent-fill)" />}
      {state === "minimum" && (
        <>
          <rect x="0.75" y="0.75" width="12.5" height="12.5" rx="2.5" fill="none" stroke="var(--accent-fill)" strokeWidth="1.5" />
          <rect x="0" y="7" width="14" height="7" rx="3" fill="var(--accent-fill)" />
          <rect x="0" y="7" width="14" height="3" fill="var(--accent-fill)" />
        </>
      )}
      {state === "missed" && (
        <>
          <rect x="0.75" y="0.75" width="12.5" height="12.5" rx="2.5" fill="none" stroke="var(--bit-missed)" strokeWidth="1.5" />
          <path d="M4 10 L10 4" stroke="var(--bit-missed)" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {(state === "pending" || state === "open") && (
        <rect x="0.75" y="0.75" width="12.5" height="12.5" rx="2.5" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray={state === "open" ? "2 2" : undefined} />
      )}
      {state === "rest" && <circle cx="7" cy="7" r="2" fill="var(--border-strong)" />}
      {(state === "inactive" || state === "future") && <rect x="0" y="0" width="14" height="14" rx="3" fill="var(--bit-0)" opacity="0.5" />}
    </svg>
  );
}

export const DAY_STATE_LABEL: Record<DayState, string> = {
  full: "full goal",
  minimum: "minimum",
  missed: "missed",
  pending: "to do",
  open: "flexible day",
  rest: "rest day",
  inactive: "not started yet",
};
