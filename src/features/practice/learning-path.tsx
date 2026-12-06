"use client";

import { ArrowRight, Check, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Pill } from "@/components/ui/primitives";
import type { LearningPath, PathSkill } from "@/domain/path";
import { BitMarker, STANDING_LABEL } from "@/features/map/standing";
import { cn } from "@/lib/cn";

/** Horizontal offsets (in rem) that make the path wind gently down the page. */
const WIND = [0, 2.75, 4, 2.75, 0, -2.75, -4, -2.75];

export function LearningPathView({ path, onStart }: { path: LearningPath; onStart: (topic: string) => void }) {
  const { current } = path;
  let n = 0;
  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-accent">
            {current ? `Suggested next, unit ${path.units.find((u) => u.skills.includes(current))?.index}` : "Path complete"}
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold text-ink">{current ? current.name : "Every topic is strong"}</h3>
          <p className="mt-0.5 text-sm text-muted">
            {current
              ? current.answered === 0
                ? "A short lesson to get you started."
                : `${STANDING_LABEL[current.standing]}: ${current.correct} of ${current.answered} answers correct so far.`
              : "Lessons stay open for review whenever you want a refresher."}
          </p>
        </div>
        {current && (
          <Button size="lg" className="w-full shrink-0 sm:w-auto" onClick={() => onStart(current.id)}>
            {current.answered === 0 ? "Start lesson" : "Continue"} <ArrowRight size={18} aria-hidden="true" />
          </Button>
        )}
      </Card>

      {path.units.map((unit) => (
        <section key={unit.group} aria-labelledby={`unit-${unit.index}`} className="flex flex-col items-center">
          <div className="mb-5 flex w-full items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-accent-fill px-4 py-3 text-accent-ink">
            <div>
              <p className="text-sm font-medium">Unit {unit.index}</p>
              <h3 id={`unit-${unit.index}`} className="font-display text-base font-semibold">
                {unit.group}
              </h3>
            </div>
            <span className="text-sm font-semibold">
              {unit.strong}/{unit.skills.length}
              <span className="sr-only"> topics strong</span>
            </span>
          </div>
          <ol className="flex w-full flex-col items-center gap-4">
            {unit.skills.map((skill) => {
              const offset = WIND[n++ % WIND.length];
              return (
                <li key={skill.id} style={{ transform: `translateX(${offset}rem)` }}>
                  <SkillNode skill={skill} onStart={() => onStart(skill.id)} />
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

function SkillNode({ skill, onStart }: { skill: PathSkill; onStart: () => void }) {
  const { standing, current } = skill;
  const strong = standing === "strong";
  const evidence = skill.answered === 0 ? "" : `, ${skill.correct} of ${skill.answered} answers correct`;
  const label = `${skill.name}: ${STANDING_LABEL[standing]}${evidence}. ${strong ? "Review" : "Start lesson"}`;
  return (
    <div className="flex w-28 flex-col items-center gap-1.5 text-center">
      {current && (
        <Pill tone="accent" className="animate-rise-in shadow-sm">
          Next
        </Pill>
      )}
      <button
        type="button"
        onClick={onStart}
        aria-label={label}
        className={cn(
          "grid size-16 place-items-center rounded-[18px] border-b-4 transition-transform duration-[var(--dur-fast)] active:translate-y-0.5 active:border-b-2",
          strong && "border-accent-strong bg-accent-fill text-accent-ink",
          (standing === "learning" || standing === "building") && "border-accent bg-accent-soft text-accent",
          standing === "new" && "border-line-strong bg-surface-2 text-muted",
          current && "ring-4 ring-accent-fill/35 ring-offset-2 ring-offset-bg",
        )}
      >
        {strong ? <Check size={28} strokeWidth={3} aria-hidden="true" /> : <Play size={24} strokeWidth={2.5} className="translate-x-0.5" aria-hidden="true" />}
      </button>
      <span className="text-sm font-semibold leading-tight text-ink">{skill.name}</span>
      <span className="flex items-center gap-1.5 text-xs text-muted" aria-hidden="true">
        <BitMarker standing={standing} />
        {STANDING_LABEL[standing]}
      </span>
    </div>
  );
}
