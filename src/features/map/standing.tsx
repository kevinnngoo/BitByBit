import type { TopicStanding } from "@/domain/challenge";
import { cn } from "@/lib/cn";

export const STANDING_LABEL: Record<TopicStanding, string> = {
  new: "Not started",
  learning: "Learning",
  building: "Building",
  strong: "Strong",
};

// ---------------------------------------------------------------------------
// Standing marker: a square bit that fills as the topic gets stronger.
// ---------------------------------------------------------------------------

export function BitMarker({ standing, className, onFill }: { standing: TopicStanding; className?: string; onFill?: boolean }) {
  // On a filled (strong) node the marker takes the node's text color instead.
  const color = onFill ? "currentColor" : standing === "learning" ? "var(--xp-fill)" : "var(--accent-fill)";
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={cn("size-3 shrink-0", className)}>
      <rect
        x="0.75"
        y="0.75"
        width="10.5"
        height="10.5"
        rx="2"
        fill="none"
        stroke={standing === "new" ? "var(--border-strong)" : color}
        strokeWidth="1.5"
        strokeDasharray={standing === "new" ? "2 1.5" : undefined}
      />
      {standing === "learning" && <rect x="2.5" y="6" width="3.5" height="3.5" rx="0.5" fill={color} />}
      {standing === "building" && <rect x="2.5" y="2.5" width="3.5" height="7" rx="0.5" fill={color} />}
      {standing === "strong" && <rect x="2.5" y="2.5" width="7" height="7" rx="0.5" fill={color} />}
    </svg>
  );
}

