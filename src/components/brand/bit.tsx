import { cn } from "@/lib/cn";

export type BitMood = "happy" | "cheer" | "resting";

/**
 * Bit, the companion: the top bit of the BitByBit staircase, with a face.
 * Drawn on a pixel grid so it stays crisp at any size. Bit is never sad:
 * "happy" is the default, "cheer" is for a clean result, "resting" for rest
 * days. Purely decorative; the surrounding text carries the meaning.
 */
export function Bit({ mood = "happy", size = 56, className }: { mood?: BitMood; size?: number; className?: string }) {
  // 24 × 24 grid, the logo's staircase: two lower rows of steps, Bit on top.
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={cn("shrink-0", className)}>
      <g fill="var(--accent-fill)">
        <rect x="0" y="18" width="6" height="6" rx="1.5" opacity="0.35" />
        <rect x="8" y="18" width="6" height="6" rx="1.5" opacity="0.35" />
        <rect x="16" y="18" width="6" height="6" rx="1.5" opacity="0.35" />
        <rect x="8" y="10" width="6" height="6" rx="1.5" opacity="0.6" />
        <rect x="16" y="10" width="6" height="6" rx="1.5" opacity="0.6" />
        <rect x="13" y="0" width="11" height="9" rx="2" />
      </g>
      <Face mood={mood} />
    </svg>
  );
}

function Face({ mood }: { mood: BitMood }) {
  return (
    <g fill="var(--accent-ink)" shapeRendering="crispEdges">
      {mood === "resting" ? (
        <>
          {/* Closed eyes, small content mouth. */}
          <rect x="15.5" y="3.5" width="2" height="0.8" />
          <rect x="19.5" y="3.5" width="2" height="0.8" />
          <rect x="17.75" y="6" width="1.5" height="0.8" />
        </>
      ) : mood === "cheer" ? (
        <>
          {/* Upturned eyes, wide smile. */}
          <rect x="15.4" y="3.6" width="0.8" height="0.8" />
          <rect x="16.2" y="2.8" width="0.8" height="0.8" />
          <rect x="17" y="3.6" width="0.8" height="0.8" />
          <rect x="19.2" y="3.6" width="0.8" height="0.8" />
          <rect x="20" y="2.8" width="0.8" height="0.8" />
          <rect x="20.8" y="3.6" width="0.8" height="0.8" />
          <rect x="16" y="5.4" width="0.8" height="0.8" />
          <rect x="16.8" y="6.2" width="3.4" height="0.8" />
          <rect x="20.2" y="5.4" width="0.8" height="0.8" />
        </>
      ) : (
        <>
          <rect x="15.8" y="2.6" width="1.4" height="2" />
          <rect x="19.8" y="2.6" width="1.4" height="2" />
          <rect x="16.4" y="5.6" width="0.8" height="0.8" />
          <rect x="17.2" y="6.4" width="2.6" height="0.8" />
          <rect x="19.8" y="5.6" width="0.8" height="0.8" />
        </>
      )}
    </g>
  );
}
