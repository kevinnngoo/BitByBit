import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("rounded-[var(--radius-md)] border border-line bg-surface p-5", className)} {...props} />;
}

export function SectionTitle({ children, action, id }: { children: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 id={id} className="text-[0.9375rem] font-semibold text-ink">
        {children}
      </h2>
      {action}
    </div>
  );
}

export function Pill({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "accent" | "xp" | "warning"; className?: string }) {
  const tones = {
    neutral: "bg-surface-2 text-muted",
    accent: "bg-accent-soft text-accent",
    xp: "bg-xp-soft text-xp",
    warning: "bg-warning-soft text-warning",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[0.8125rem] font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

/** A row of bits used as a progress indicator (non-color: filled vs outlined). */
export function BitProgress({ total, filled, current, label }: { total: number; filled: number; current?: number; label: string }) {
  return (
    <div className="flex items-center gap-1.5" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={filled}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-2.5 flex-1 rounded-[3px] transition-colors duration-[var(--dur-base)]",
            i < filled ? "bg-accent-fill" : "bg-surface-3",
            i === current && i >= filled && "ring-2 ring-accent-fill ring-offset-1 ring-offset-surface",
          )}
        />
      ))}
    </div>
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export const inputClass =
  "h-10 w-full rounded-[var(--radius-sm)] border border-line-strong bg-surface px-3 text-[0.9375rem] text-ink placeholder:text-faint focus:border-signal focus:outline-none focus-visible:outline-2";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[var(--radius-md)] bg-surface-2", className)} />;
}
