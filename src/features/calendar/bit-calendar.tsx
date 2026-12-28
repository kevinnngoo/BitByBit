"use client";

import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { AppState, Habit } from "@/domain/types";
import { formatDate, type LocalDate, type Weekday } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { buildCalendar, describeDay, type CalendarDay } from "./calendar-data";

const INTENSITY_BG = ["var(--bit-0)", "var(--bit-1)", "var(--bit-2)", "var(--bit-3)", "var(--bit-4)"];
const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

/**
 * The signature moment (DESIGN.md): when a day goes from empty to done, or
 * from minimum to full, while the calendar is on screen, its square fills
 * from the bottom-left corner in four steps. Never on first render, so
 * opening a page doesn't replay history. Reduced motion shows it filled.
 */
function useFillMoment(day: CalendarDay): number {
  const level = day.future ? 0 : day.intensity === 0 ? 0 : day.hasFull ? 2 : 1;
  const [prev, setPrev] = useState(level);
  const [plays, setPlays] = useState(0);
  if (level !== prev) {
    setPrev(level);
    // Rising plays the fill; undoing drops back to the plain square.
    setPlays((n) => (level > prev ? n + 1 : 0));
  }
  return plays;
}

function Cell({ day, size }: { day: CalendarDay; size: number }) {
  const plays = useFillMoment(day);
  if (day.future) return <span className="block rounded-[3px]" style={{ width: size, height: size }} />;
  const fill = INTENSITY_BG[day.intensity];
  const partial = day.intensity > 0 && !day.hasFull;
  return (
    <span
      className={cn("relative block overflow-hidden rounded-[3px]", day.missed.length > 0 && day.intensity === 0 && "ring-1 ring-inset ring-[var(--bit-missed)]")}
      style={{ width: size, height: size, background: partial || plays > 0 ? "var(--bit-0)" : fill }}
    >
      {plays > 0 ? (
        // Keyed by play count so a second completion restarts the fill.
        <span
          key={plays}
          data-fill-moment=""
          className="animate-bit-fill absolute inset-x-0 bottom-0 block"
          style={{ height: partial ? "55%" : "100%", background: fill }}
        />
      ) : (
        partial && <span className="absolute inset-x-0 bottom-0 block" style={{ height: "55%", background: fill }} />
      )}
    </span>
  );
}

export function BitCalendar({
  state,
  habits,
  today,
  weekStartsOn,
  weeks,
  cellSize = 14,
  interactive = true,
  onSelect,
  selected,
}: {
  state: AppState;
  habits: Habit[];
  today: LocalDate;
  weekStartsOn: Weekday;
  weeks: number;
  cellSize?: number;
  interactive?: boolean;
  onSelect?: (day: CalendarDay) => void;
  selected?: LocalDate;
}) {
  const data = useMemo(
    () => buildCalendar({ state, habits, today, weekStartsOn, weeks }),
    [state, habits, today, weekStartsOn, weeks],
  );
  const gap = Math.max(2, Math.round(cellSize / 4.5));
  const [focusDate, setFocusDate] = useState<LocalDate>(selected ?? today);
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // On narrow screens, open on the latest weeks (today is always in the last column). Runs only when
  // the range changes, so it never pulls someone back while they look at older months.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weeks, cellSize, today]);

  const flat = data.flatMap((w) => w.days);
  const indexOf = (d: LocalDate) => flat.findIndex((x) => x.date === d);

  function move(e: KeyboardEvent, from: LocalDate) {
    const i = indexOf(from);
    const delta = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key];
    let target: number | null = null;
    if (delta !== undefined) target = i + delta;
    if (e.key === "Home") target = 0;
    if (e.key === "End") target = indexOf(today);
    if (target === null) return;
    e.preventDefault();
    const day = flat[Math.max(0, Math.min(target, flat.length - 1))];
    if (!day || day.future) return;
    setFocusDate(day.date);
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${day.date}"]`)?.focus();
  }

  const monthLabels = monthLabelsFor(data.map((w) => w.days[0].date));

  return (
    <div ref={scrollRef} className="overflow-x-auto pb-1">
      <div className="inline-flex flex-col" style={{ gap }}>
        <div className="flex pl-5" style={{ gap }} aria-hidden="true">
          {monthLabels.map((m, i) => (
            <span key={i} className="text-[0.65rem] font-medium text-faint" style={{ width: cellSize, overflow: "visible", whiteSpace: "nowrap" }}>
              {m}
            </span>
          ))}
        </div>
        <div className="flex" style={{ gap }}>
          <div className="flex w-4 flex-col" style={{ gap }} aria-hidden="true">
            {Array.from({ length: 7 }, (_, r) => (
              <span key={r} className="text-[0.6rem] leading-none text-faint" style={{ height: cellSize, lineHeight: `${cellSize}px` }}>
                {r % 2 === 1 ? WEEKDAY_LABELS[(weekStartsOn + r) % 7] : ""}
              </span>
            ))}
          </div>
          <div
            ref={gridRef}
            role={interactive ? "grid" : "img"}
            aria-label={interactive ? "Bit Calendar: daily activity. Use arrow keys to move between days." : `Bit Calendar for the last ${weeks} weeks`}
            className="flex"
            style={{ gap }}
          >
            {data.map((w) => (
              <div key={w.start} role={interactive ? "row" : undefined} className="flex flex-col" style={{ gap }}>
                {w.days.map((d) => {
                  const label = describeDay(d, formatDate(d.date, { weekday: "long", month: "long", day: "numeric" }));
                  if (!interactive || d.future) {
                    return (
                      <span key={d.date} role={interactive ? "gridcell" : undefined} aria-label={interactive && !d.future ? label : undefined} title={d.future ? undefined : label}>
                        <Cell day={d} size={cellSize} />
                      </span>
                    );
                  }
                  return (
                    <button
                      key={d.date}
                      type="button"
                      role="gridcell"
                      data-date={d.date}
                      aria-label={label}
                      aria-selected={selected === d.date}
                      tabIndex={d.date === focusDate ? 0 : -1}
                      title={label}
                      onClick={() => {
                        setFocusDate(d.date);
                        onSelect?.(d);
                      }}
                      onKeyDown={(e) => move(e, d.date)}
                      className={cn("rounded-[4px] outline-offset-1", selected === d.date && "ring-2 ring-ink ring-offset-1 ring-offset-surface", d.date === today && selected !== d.date && "ring-1 ring-accent")}
                    >
                      <Cell day={d} size={cellSize} />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CalendarLegend() {
  const items: { label: string; day: Partial<CalendarDay> }[] = [
    { label: "No activity", day: { intensity: 0, hasFull: false, missed: [] } },
    { label: "Missed", day: { intensity: 0, hasFull: false, missed: ["x"] } },
    { label: "Minimum", day: { intensity: 1, hasFull: false, missed: [] } },
    { label: "Full", day: { intensity: 2, hasFull: true, missed: [] } },
    { label: "Several", day: { intensity: 4, hasFull: true, missed: [] } },
  ];
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          <Cell day={{ date: "", future: false, bits: 0, entries: [], pending: [], ...it.day } as CalendarDay} size={12} />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/** Label the first week of each month, skipping labels that would collide with the previous one. */
function monthLabelsFor(weekStarts: LocalDate[]): string[] {
  const labels: string[] = [];
  let lastAt = -10;
  weekStarts.forEach((date, i) => {
    const prev = weekStarts[i - 1];
    const isNewMonth = !prev || date.slice(5, 7) !== prev.slice(5, 7);
    if (isNewMonth && i - lastAt >= 3) {
      labels.push(formatDate(date, { month: "short" }));
      lastAt = i;
    } else labels.push("");
  });
  return labels;
}
