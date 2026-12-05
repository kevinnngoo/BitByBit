"use client";

import { ArrowRight, Check, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Pill } from "@/components/ui/primitives";
import type { LearningPath, PathSkill } from "@/domain/path";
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
          <p className="font-pixel text-[0.65rem] uppercase tracking-wider text-accent">
            {current ? `Up next · Unit ${path.units.find((u) => u.skills.includes(current))?.index}` : "Path complete"}
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold text-ink">{current ? current.topic.name : "Every skill mastered"}</h3>
          <p className="mt-0.5 text-sm text-muted">
            {current
              ? current.seen === 0
                ? "A short lesson to get you started."
                : `${current.mastered} of ${current.total} questions mastered. Keep going.`
              : "Lessons stay open for review whenever you want a refresher."}
          </p>
        </div>
        {current && (
          <Button size="lg" className="w-full shrink-0 sm:w-auto" onClick={() => onStart(current.topic.id)}>
            {current.seen === 0 ? "Start lesson" : "Continue"} <ArrowRight size={18} aria-hidden="true" />
          </Button>
        )}
      </Card>

      {path.units.map((unit) => (
        <section key={unit.group} aria-labelledby={`unit-${unit.index}`} className="flex flex-col items-center">
          <div className="mb-5 flex w-full items-center justify-between gap-3 rounded-[var(--radius-lg)] bg-accent-fill px-4 py-3 text-accent-ink">
            <div>
              <p className="font-pixel text-[0.65rem] uppercase tracking-wider opacity-85">Unit {unit.index}</p>
              <h3 id={`unit-${unit.index}`} className="font-display text-base font-semibold">
                {unit.group}
              </h3>
            </div>
            <span className="text-sm font-semibold">
              {unit.mastered}/{unit.skills.length}
              <span className="sr-only"> skills mastered</span>
            </span>
          </div>
          <ol className="flex w-full flex-col items-center gap-4">
            {unit.skills.map((skill) => {
              const offset = WIND[n++ % WIND.length];
              return (
                <li key={skill.topic.id} style={{ transform: `translateX(${offset}rem)` }}>
                  <SkillNode skill={skill} onStart={() => onStart(skill.topic.id)} />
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
  const { status, current } = skill;
  const label = `${skill.topic.name}: ${
    status === "mastered" ? "mastered" : status === "new" ? "not started" : `${skill.mastered} of ${skill.total} questions mastered`
  }. ${status === "mastered" ? "Review" : "Start lesson"}`;
  return (
    <div className="flex w-28 flex-col items-center gap-1.5 text-center">
      {current && (
        <Pill tone="accent" className="animate-rise-in shadow-sm">
          Start
        </Pill>
      )}
      <button
        type="button"
        onClick={onStart}
        aria-label={label}
        className={cn(
          "grid size-16 place-items-center rounded-[18px] border-b-4 transition-transform duration-[var(--dur-fast)] active:translate-y-0.5 active:border-b-2",
          status === "mastered" && "border-accent-strong bg-accent-fill text-accent-ink",
          status === "started" && "border-accent bg-accent-soft text-accent",
          status === "new" && "border-line-strong bg-surface-2 text-muted",
          current && "ring-4 ring-accent-fill/35 ring-offset-2 ring-offset-bg",
        )}
      >
        {status === "mastered" ? <Check size={28} strokeWidth={3} aria-hidden="true" /> : <Play size={24} strokeWidth={2.5} className="translate-x-0.5" aria-hidden="true" />}
      </button>
      <span className="text-sm font-semibold leading-tight text-ink">{skill.topic.name}</span>
      <SkillBits skill={skill} />
    </div>
  );
}

/** One bit per question: filled = mastered, outlined = seen, empty = not yet. */
function SkillBits({ skill }: { skill: PathSkill }) {
  return (
    <span className="flex flex-wrap justify-center gap-[3px]" aria-hidden="true">
      {Array.from({ length: skill.total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "size-[7px] rounded-[2px]",
            i < skill.mastered ? "bg-accent-fill" : i < skill.seen ? "border border-accent-fill" : "bg-surface-3",
          )}
        />
      ))}
    </span>
  );
}
