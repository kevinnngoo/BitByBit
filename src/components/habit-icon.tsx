import {
  BookOpen,
  Brain,
  Brush,
  Code,
  Droplet,
  Dumbbell,
  Footprints,
  Music,
  PenLine,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { HabitColor, HabitIcon as HabitIconName } from "@/domain/types";
import { cn } from "@/lib/cn";

export const HABIT_ICON_COMPONENTS: Record<HabitIconName, LucideIcon> = {
  code: Code,
  dumbbell: Dumbbell,
  book: BookOpen,
  sparkles: Sparkles,
  brush: Brush,
  pen: PenLine,
  footprints: Footprints,
  brain: Brain,
  music: Music,
  droplet: Droplet,
};

/** Soft background + strong foreground per habit color (tokens in globals.css). */
export const HABIT_COLOR_CLASSES: Record<HabitColor, string> = {
  teal: "bg-[var(--hc-teal-bg)] text-[var(--hc-teal-fg)]",
  blue: "bg-[var(--hc-blue-bg)] text-[var(--hc-blue-fg)]",
  violet: "bg-[var(--hc-violet-bg)] text-[var(--hc-violet-fg)]",
  amber: "bg-[var(--hc-amber-bg)] text-[var(--hc-amber-fg)]",
  rose: "bg-[var(--hc-rose-bg)] text-[var(--hc-rose-fg)]",
  slate: "bg-[var(--hc-slate-bg)] text-[var(--hc-slate-fg)]",
};

export function HabitIcon({ icon, color, size = 18, className }: { icon: HabitIconName; color: HabitColor; size?: number; className?: string }) {
  const Icon = HABIT_ICON_COMPONENTS[icon];
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-[10px]", HABIT_COLOR_CLASSES[color], className)} aria-hidden="true">
      <Icon size={size} strokeWidth={2.2} />
    </span>
  );
}
