import { cn } from "@/lib/cn";

/**
 * The BitByBit mark: six bits stacked into a staircase. Each step up is
 * brighter. Small actions accumulating into progress.
 */
export function LogoMark({ size = 24, className }: { size?: number; className?: string }) {
  const cells: [number, number, number][] = [
    [0, 2, 0.35], [1, 2, 0.35], [2, 2, 0.35],
    [1, 1, 0.65], [2, 1, 0.65],
    [2, 0, 1],
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 22 22"
      aria-hidden="true"
      className={cn("shrink-0 text-accent-fill", className)}
    >
      {cells.map(([x, y, o]) => (
        <rect key={`${x}-${y}`} x={x * 8} y={y * 8} width="6" height="6" rx="1.5" fill="currentColor" opacity={o} />
      ))}
    </svg>
  );
}

export function Wordmark({ className, size = 22 }: { className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark size={size} />
      <span className="font-display text-[1.05rem] font-bold tracking-tight text-ink">
        Bit<span className="text-accent">By</span>Bit
      </span>
    </span>
  );
}
