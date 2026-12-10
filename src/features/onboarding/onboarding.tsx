"use client";

import { ArrowLeft, ArrowRight, BookOpen, Check, Dumbbell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Wordmark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { BitProgress, inputClass } from "@/components/ui/primitives";
import { availableTopics } from "@/content/bank";
import { LANGUAGE_LIST, LANGUAGES, type LanguageId } from "@/content/languages";
import { completeOnboarding, DEFAULT_CODING_IDENTITY, fullCodingMinutes } from "@/domain/state";
import type { CareerGoal, Schedule } from "@/domain/types";
import { cn } from "@/lib/cn";
import { cloudConfigured } from "@/sync/supabase";
import { dispatch, useStore } from "@/store/app-store";

const GOALS: { id: CareerGoal; label: string }[] = [
  { id: "first-job", label: "Land my first developer job" },
  { id: "better-job", label: "Move to a better tech job" },
  { id: "interviews", label: "Prepare for technical interviews" },
  { id: "school", label: "Do well in my CS classes" },
  { id: "level-up", label: "Get stronger at my current job" },
  { id: "curious", label: "Just keep learning" },
];

type Level = "new" | "fundamentals" | "custom" | "mix";
/** Topic presets for a level, built from the language's curriculum (the first unit = its fundamentals). */
function presetTopics(language: LanguageId, level: Exclude<Level, "custom">): string[] {
  const topics = availableTopics(language);
  const firstUnit = topics.filter((t) => t.group === topics[0]?.group).map((t) => t.id);
  if (level === "new") return firstUnit.slice(0, Math.max(3, Math.ceil(firstUnit.length / 2)));
  if (level === "fundamentals") return firstUnit;
  return [];
}

function levelsFor(language: LanguageId): { id: Level; label: string; detail: string }[] {
  const topics = availableTopics(language);
  const names = (ids: string[]) =>
    topics
      .filter((t) => ids.includes(t.id))
      .map((t) => t.name.toLowerCase())
      .join(", ");
  const name = LANGUAGES[language].name;
  return [
    { id: "new", label: `I'm new to ${name}`, detail: `Start with ${names(presetTopics(language, "new"))}.` },
    { id: "fundamentals", label: "I'm working on the fundamentals", detail: `Everything in ${topics[0]?.group ?? "the first unit"}.` },
    { id: "mix", label: "I know the basics. Mix it all up", detail: `All ${topics.length} topics.` },
    { id: "custom", label: "Let me pick topics", detail: "Choose exactly what you're studying right now." },
  ];
}

const MINUTES = [5, 15, 30, 45, 60];
const FREQUENCIES: { id: string; label: string; schedule: Schedule }[] = [
  { id: "daily", label: "Every day", schedule: { kind: "daily" } },
  { id: "5", label: "5× a week", schedule: { kind: "weeklyTarget", timesPerWeek: 5 } },
  { id: "3", label: "3× a week", schedule: { kind: "weeklyTarget", timesPerWeek: 3 } },
];

const STEPS = 4;

export function Onboarding() {
  const snap = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<CareerGoal | undefined>();
  const [language, setLanguage] = useState<LanguageId>("java");
  const [level, setLevel] = useState<Level>("fundamentals");
  const [topics, setTopics] = useState<string[]>([]);
  const [minutes, setMinutes] = useState(30);
  const [frequency, setFrequency] = useState("5");
  const [identity, setIdentity] = useState(DEFAULT_CODING_IDENTITY);
  const [extras, setExtras] = useState<("fitness" | "reading")[]>([]);
  const [name, setName] = useState("");
  const ids = { identity: useId(), name: useId() };

  const onboarded = snap.status === "ready" && snap.state.profile.onboardingCompleted;
  // Set when this visit completes onboarding, so we go to the first challenge instead of Today.
  const finishing = useRef(false);
  useEffect(() => {
    if (onboarded && !finishing.current) router.replace("/today");
  }, [onboarded, router]);

  function topicsFor(l: Level): string[] {
    return l === "custom" ? topics : presetTopics(language, l);
  }

  function finish() {
    finishing.current = true;
    dispatch((s, ctx) =>
      completeOnboarding(
        s,
        {
          displayName: name,
          careerGoal: goal,
          language,
          learningTopics: topicsFor(level),
          dailyMinutes: minutes,
          identity,
          codingSchedule: FREQUENCIES.find((f) => f.id === frequency)!.schedule,
          extras,
        },
        ctx,
      ),
    );
    router.push("/challenge?daily=1");
  }

  if (snap.status !== "ready" || onboarded) return null;

  const canContinue = step !== 1 || level !== "custom" || topics.length > 0;

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 py-6 sm:py-10">
      <div className="flex items-center justify-between">
        <Wordmark />
        {step > 0 && (
          <span className="font-pixel text-base text-muted" aria-hidden="true">
            {step}/{STEPS}
          </span>
        )}
      </div>
      {step > 0 && (
        <div className="mt-5">
          <BitProgress total={STEPS} filled={step - 1} current={step - 1} label={`Setup step ${step} of ${STEPS}`} />
        </div>
      )}

      <div key={step} className="animate-rise-in flex flex-1 flex-col pt-8 sm:pt-12">
        {step === 0 && (
          <div className="flex flex-1 flex-col justify-center gap-6 pb-16">
            <StackedBits />
            <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
              Become a better developer, <span className="text-accent">five minutes at a time.</span>
            </h1>
            <p className="text-lg text-muted">
              Short daily coding challenges in Java, Python, JavaScript or SQL, flexible goals that respect busy days, and a calendar that shows every bit of progress. Setup takes about a minute.
            </p>
            <div>
              <Button size="lg" onClick={() => setStep(1)}>
                Get started <ArrowRight size={18} aria-hidden="true" />
              </Button>
            </div>
            <p className="text-xs text-faint">No account needed yet. Your progress is saved in this browser.</p>
            {cloudConfigured && (
              <p className="text-sm text-muted">
                Already have an account?{" "}
                <Link href="/sign-in" className="font-medium text-accent underline-offset-4 hover:underline">
                  Sign in
                </Link>
              </p>
            )}
          </div>
        )}

        {step === 1 && (
          <Step title="What are you working toward?" hint="This helps us pick the right questions. You can skip it.">
            <ChoiceList>
              {GOALS.map((g) => (
                <Choice key={g.id} selected={goal === g.id} onClick={() => setGoal(goal === g.id ? undefined : g.id)}>
                  {g.label}
                </Choice>
              ))}
            </ChoiceList>
            <h2 className="mt-8 font-display text-lg font-semibold">What do you want to practice?</h2>
            <p className="mt-1 text-sm text-muted">Pick one to start. Your progress in each language is kept if you switch later.</p>
            <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Language">
              {LANGUAGE_LIST.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="radio"
                  aria-checked={language === l.id}
                  onClick={() => {
                    setLanguage(l.id);
                    setTopics([]);
                  }}
                  className={cn(
                    "flex flex-col items-start rounded-[var(--radius-md)] border-2 px-3.5 py-3 text-left transition-colors",
                    language === l.id ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-line-strong",
                  )}
                >
                  <span className="font-display font-semibold text-ink">{l.name}</span>
                  <span className="mt-0.5 text-xs text-muted">{l.tagline}</span>
                </button>
              ))}
            </div>
            <h2 className="mt-8 font-display text-lg font-semibold">Where are you with {LANGUAGES[language].name}?</h2>
            <ChoiceList>
              {levelsFor(language).map((l) => (
                <Choice key={l.id} selected={level === l.id} onClick={() => setLevel(l.id)} detail={l.detail}>
                  {l.label}
                </Choice>
              ))}
            </ChoiceList>
            {level === "custom" && (
              <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Topics you're studying">
                {availableTopics(language).map((t) => {
                  const on = topics.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTopics(on ? topics.filter((x) => x !== t.id) : [...topics, t.id])}
                      className={cn("rounded-full border px-3 py-1.5 text-sm font-medium", on ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:text-ink")}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            )}
          </Step>
        )}

        {step === 2 && (
          <Step title="How much time do you have on a normal day?" hint="On hard days, the 5-minute challenge is enough. This sets your full goal for normal days.">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Minutes per day">
              {MINUTES.map((m) => (
                <Chip key={m} selected={minutes === m} onClick={() => setMinutes(m)}>
                  {m} min
                </Chip>
              ))}
            </div>
            <h2 className="mt-8 font-display text-lg font-semibold">How often do you want to code?</h2>
            <p className="mt-1 text-sm text-muted">Pick something you can actually keep up. Fewer days done consistently beats every day abandoned.</p>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Frequency">
              {FREQUENCIES.map((f) => (
                <Chip key={f.id} selected={frequency === f.id} onClick={() => setFrequency(f.id)}>
                  {f.label}
                </Chip>
              ))}
            </div>
            <div className="mt-8 rounded-[var(--radius-lg)] border border-line bg-surface p-4 text-sm">
              <p className="font-semibold text-ink">Your coding habit</p>
              <p className="mt-2 text-muted">
                <span className="font-medium text-ink">Minimum:</span> the daily 5-question challenge (about 4 minutes)
              </p>
              <p className="mt-1 text-muted">
                <span className="font-medium text-ink">Full:</span> {fullCodingMinutes(minutes)} minutes of coding: projects, courses, interview prep
              </p>
            </div>
          </Step>
        )}

        {step === 3 && (
          <Step title="Who are you becoming?" hint="Habits stick when they're about identity, not just outcomes. Edit this to make it yours.">
            <label htmlFor={ids.identity} className="sr-only">
              Identity statement
            </label>
            <input id={ids.identity} className={cn(inputClass, "h-12 text-base")} value={identity} maxLength={140} onChange={(e) => setIdentity(e.target.value)} />

            <h2 className="mt-8 font-display text-lg font-semibold">Track anything else? (optional)</h2>
            <p className="mt-1 text-sm text-muted">BitByBit is built around coding, but you can add simple habits too. They&apos;re editable later.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Toggle icon={<Dumbbell size={18} />} label="Workouts" detail="3× a week" on={extras.includes("fitness")} onClick={() => setExtras(toggle(extras, "fitness"))} />
              <Toggle icon={<BookOpen size={18} />} label="Reading" detail="2 pages min · 20 full" on={extras.includes("reading")} onClick={() => setExtras(toggle(extras, "reading"))} />
            </div>

            <div className="mt-8 flex flex-col gap-1.5">
              <label htmlFor={ids.name} className="text-sm font-semibold">
                What should we call you? (optional)
              </label>
              <input id={ids.name} className={inputClass} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="First name or nickname" autoComplete="given-name" />
            </div>
          </Step>
        )}

        {step === 4 && (
          <Step title="Your first bit" hint="Let's do today's challenge right now: five questions, about four minutes. Getting some wrong is how it works. Every answer comes with an explanation.">
            <div className="rounded-[var(--radius-lg)] border border-accent/30 bg-accent-soft/50 p-5">
              <ul className="flex flex-col gap-2 text-sm text-ink">
                <li className="flex gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /> Completes your coding minimum for today
                </li>
                <li className="flex gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /> Adds your first bit to the calendar
                </li>
                <li className="flex gap-2">
                  <Check size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" /> Missed questions come back later for review
                </li>
              </ul>
            </div>
          </Step>
        )}
      </div>

      {step > 0 && (
        <div className="sticky bottom-0 -mx-5 mt-8 flex items-center justify-between gap-3 border-t border-line bg-bg/95 px-5 py-4 backdrop-blur">
          <Button variant="ghost" onClick={() => setStep(step - 1)}>
            <ArrowLeft size={16} aria-hidden="true" /> Back
          </Button>
          {step < STEPS ? (
            <Button size="lg" disabled={!canContinue} onClick={() => setStep(step + 1)}>
              Continue <ArrowRight size={18} aria-hidden="true" />
            </Button>
          ) : (
            <Button size="lg" onClick={finish}>
              Start my first challenge <ArrowRight size={18} aria-hidden="true" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function Step({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {hint && <p className="mt-2 text-muted">{hint}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

function ChoiceList({ children }: { children: ReactNode }) {
  return <div className="mt-3 flex flex-col gap-2">{children}</div>;
}

function Choice({ selected, onClick, children, detail }: { selected: boolean; onClick: () => void; children: ReactNode; detail?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border-2 px-4 py-3 text-left transition-colors",
        selected ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-line-strong",
      )}
    >
      <span>
        <span className="block font-medium text-ink">{children}</span>
        {detail && <span className="mt-0.5 block text-sm text-muted">{detail}</span>}
      </span>
      <span className={cn("grid size-5 shrink-0 place-items-center rounded-[5px] border", selected ? "border-accent bg-accent-fill text-accent-ink" : "border-line-strong")} aria-hidden="true">
        {selected && <Check size={13} />}
      </span>
    </button>
  );
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn("h-11 rounded-[var(--radius-md)] border-2 px-4 font-semibold", selected ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface text-muted hover:text-ink")}
    >
      {children}
    </button>
  );
}

function Toggle({ icon, label, detail, on, onClick }: { icon: ReactNode; label: string; detail: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("flex items-center gap-3 rounded-[var(--radius-md)] border-2 px-4 py-3 text-left", on ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-line-strong")}
    >
      <span className="text-muted" aria-hidden="true">
        {icon}
      </span>
      <span className="flex-1">
        <span className="block font-medium">{label}</span>
        <span className="block text-xs text-muted">{detail}</span>
      </span>
      <span className={cn("grid size-5 place-items-center rounded-[5px] border", on ? "border-accent bg-accent-fill text-accent-ink" : "border-line-strong")} aria-hidden="true">
        {on && <Check size={13} />}
      </span>
    </button>
  );
}

function StackedBits() {
  const rows = [1, 2, 3, 4];
  return (
    <div className="flex items-end gap-1.5" aria-hidden="true">
      {rows.map((h, i) => (
        <div key={i} className="flex flex-col gap-1.5">
          {Array.from({ length: h }, (_, j) => (
            <span
              key={j}
              className="animate-bit-pop block size-4 rounded-[4px] bg-accent-fill"
              style={{ opacity: 0.35 + (i / rows.length) * 0.65, animationDelay: `${(i * 4 + j) * 50}ms` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
