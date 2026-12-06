"use client";

import { ArrowRight, Check, ChevronDown, Search, X } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, QUESTION_TYPES, type Question, type QuestionType } from "@/content/schema";
import { topicName } from "@/content/topics";
import { Bit } from "@/components/brand/bit";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/primitives";
import { filterQuestions, NO_FILTER, pickFromList, type QuestionFilter, type QuestionRow, type QuestionStatus, type StudyPlan } from "@/domain/library";
import { PRACTICE_QUESTION_COUNT } from "@/domain/challenge";
import { BitMarker, STANDING_LABEL } from "@/features/map/standing";
import { cn } from "@/lib/cn";

// ---------------------------------------------------------------------------
// Study plans
// ---------------------------------------------------------------------------

export function StudyPlans({ plans, onLesson }: { plans: StudyPlan[]; onLesson: (topic: string) => void }) {
  return (
    <ul className="grid overflow-hidden rounded-[var(--radius-md)] border border-line bg-surface sm:grid-cols-2">
      {plans.map((plan, i) => (
        <li
          key={plan.group}
          className={cn(
            "flex flex-col gap-3 border-line p-5",
            i > 0 && "border-t",
            i === 1 && "sm:border-t-0",
            i % 2 === 1 && "sm:border-l",
          )}
        >
          <span className="flex flex-wrap gap-1" aria-hidden="true">
            {plan.topics.map((t) => (
              <BitMarker key={t.id} standing={t.standing} className="size-3.5" />
            ))}
          </span>
          <div>
            <h3 className="font-display text-base font-semibold text-ink">{plan.group}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{plan.description}</p>
          </div>
          <p className="text-sm text-muted">
            {plan.topics.length} topics, {plan.questionCount} questions.{" "}
            <span className="text-ink">{plan.status === "not-started" ? "Not started" : `${plan.strong} of ${plan.topics.length} strong`}</span>
          </p>
          <details className="group text-sm">
            <summary className="cursor-pointer list-none font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
              <span className="underline decoration-line-strong underline-offset-4 group-open:decoration-accent">Topics in this plan</span>
            </summary>
            <ol className="mt-2 flex flex-col">
              {plan.topics.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onLesson(t.id)}
                    className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left hover:bg-surface-2"
                  >
                    <BitMarker standing={t.standing} />
                    <span className="min-w-0 flex-1 text-ink">{t.name}</span>
                    <span className="sr-only">, {STANDING_LABEL[t.standing]}. Start lesson</span>
                  </button>
                </li>
              ))}
            </ol>
          </details>
          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
            {plan.next ? (
              <>
                <Button
                  size="sm"
                  variant={plan.status === "in-progress" ? "primary" : "secondary"}
                  onClick={() => onLesson(plan.next!.id)}
                  aria-label={`${plan.status === "not-started" ? "Start plan" : "Continue"}: ${plan.group}, next ${plan.next.name}`}
                >
                  {plan.status === "not-started" ? "Start plan" : "Continue"} <ArrowRight size={15} aria-hidden="true" />
                </Button>
                <span className="text-sm text-muted">Next: {plan.next.name}</span>
              </>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => onLesson(plan.topics[0].id)}>
                Review plan
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Question list
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<QuestionStatus, string> = { new: "Not tried", correct: "Correct", missed: "Missed" };
const PAGE = 20;

export function QuestionList({
  rows,
  topics,
  onPick,
}: {
  rows: QuestionRow[];
  topics: { id: string; name: string }[];
  onPick: (questionIds: string[]) => void;
}) {
  const [filter, setFilter] = useState<QuestionFilter>(NO_FILTER);
  const [shown, setShown] = useState(PAGE);
  const [topicsOpen, setTopicsOpen] = useState(false);
  const ids = useId();
  const types = useMemo(() => QUESTION_TYPES.filter((t) => rows.some((r) => r.question.type === t)), [rows]);
  const filtered = useMemo(() => filterQuestions(rows, filter, topicName), [rows, filter]);
  const active = filter !== NO_FILTER;

  function update(patch: Partial<QuestionFilter>) {
    setFilter((f) => ({ ...f, ...patch }));
    setShown(PAGE);
  }
  const toggleTopic = (id: string) =>
    update({ topics: filter.topics.includes(id) ? filter.topics.filter((x) => x !== id) : [...filter.topics, id] });
  const toggleDifficulty = (d: Question["difficulty"]) =>
    update({ difficulties: filter.difficulties.includes(d) ? filter.difficulties.filter((x) => x !== d) : [...filter.difficulties, d] });

  const select = "h-9 rounded-[var(--radius-sm)] border border-line-strong bg-surface px-2.5 text-sm text-ink focus:border-signal focus:outline-none";

  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] border border-line bg-surface">
      <div className="flex flex-col gap-3 border-b border-line p-4">
        <label className="relative block">
          <span className="sr-only">Search questions</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" aria-hidden="true" />
          <input
            type="search"
            value={filter.query}
            onChange={(e) => update({ query: e.target.value })}
            placeholder={`Search ${rows.length} questions`}
            className={cn(inputClass, "h-9 pl-9 text-sm")}
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={topicsOpen}
            aria-controls={`${ids}-topics`}
            onClick={() => setTopicsOpen((o) => !o)}
            className={cn(select, "inline-flex items-center gap-1.5", filter.topics.length > 0 && "border-ink")}
          >
            {filter.topics.length === 0 ? "All topics" : filter.topics.length === 1 ? topicName(filter.topics[0]) : `${filter.topics.length} topics`}
            <ChevronDown size={14} className={cn("text-muted transition-transform", topicsOpen && "rotate-180")} aria-hidden="true" />
          </button>
          <div role="group" aria-label="Difficulty" className="flex">
            {([1, 2, 3] as const).map((d, i) => {
              const on = filter.difficulties.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDifficulty(d)}
                  className={cn(
                    "h-9 border border-line-strong px-3 text-sm",
                    i === 0 && "rounded-l-[var(--radius-sm)]",
                    i === 2 && "rounded-r-[var(--radius-sm)]",
                    i > 0 && "-ml-px",
                    on ? "relative z-10 border-ink bg-ink text-bg" : "bg-surface text-ink hover:bg-surface-2",
                  )}
                >
                  {DIFFICULTY_LABELS[d]}
                </button>
              );
            })}
          </div>
          <label className="sr-only" htmlFor={`${ids}-type`}>
            Type
          </label>
          <select id={`${ids}-type`} className={select} value={filter.type ?? ""} onChange={(e) => update({ type: (e.target.value || null) as QuestionType | null })}>
            <option value="">Any type</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor={`${ids}-status`}>
            Your status
          </label>
          <select
            id={`${ids}-status`}
            className={select}
            value={filter.status ?? ""}
            onChange={(e) => update({ status: (e.target.value || null) as QuestionStatus | null })}
          >
            <option value="">Any status</option>
            <option value="new">Not tried</option>
            <option value="missed">Missed</option>
            <option value="correct">Correct</option>
          </select>
          {active && (
            <button type="button" onClick={() => update(NO_FILTER)} className="inline-flex h-9 items-center gap-1 px-1 text-sm font-medium text-muted hover:text-ink">
              <X size={14} aria-hidden="true" /> Clear
            </button>
          )}
        </div>
        {topicsOpen && (
          <fieldset id={`${ids}-topics`} className="rounded-[var(--radius-sm)] border border-line p-3">
            <legend className="px-1 text-xs font-medium text-muted">Topics to include</legend>
            <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
              {topics.map((t) => (
                <label key={t.id} className="flex cursor-pointer items-center gap-2 py-1 text-sm text-ink">
                  <input type="checkbox" className="size-4 accent-[var(--accent-fill)]" checked={filter.topics.includes(t.id)} onChange={() => toggleTopic(t.id)} />
                  {t.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted" role="status">
            {filtered.length === rows.length ? `${rows.length} questions` : `Showing ${filtered.length} of ${rows.length}`}
          </p>
          <Button size="sm" disabled={filtered.length === 0} onClick={() => onPick(pickFromList(filtered, PRACTICE_QUESTION_COUNT))}>
            Practice {filtered.length > 0 ? `${Math.min(PRACTICE_QUESTION_COUNT, filtered.length)} ` : ""}from this list <ArrowRight size={15} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 p-8 text-center">
          <Bit size={48} />
          <p className="text-sm text-muted">No questions match these filters. Try fewer filters or another word.</p>
        </div>
      ) : (
        <>
          <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_9rem_5rem_6rem_4.5rem] gap-4 border-b border-line px-4 py-2 text-xs font-medium text-faint md:grid">
            <span>Question</span>
            <span>Topic</span>
            <span>Difficulty</span>
            <span>Your answer</span>
            <span />
          </div>
          <ul className="divide-y divide-line">
            {filtered.slice(0, shown).map((row) => (
              <QuestionItem key={row.question.id} row={row} onTry={() => onPick([row.question.id])} />
            ))}
          </ul>
          {shown < filtered.length && (
            <div className="border-t border-line p-3 text-center">
              <Button size="sm" variant="ghost" onClick={() => setShown((n) => n + PAGE)}>
                Show {Math.min(PAGE, filtered.length - shown)} more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function QuestionItem({ row, onTry }: { row: QuestionRow; onTry: () => void }) {
  const { question: q, status } = row;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[minmax(0,1fr)_9rem_5rem_6rem_4.5rem]">
      <div className="min-w-0">
        <p className="text-[0.9375rem] font-medium text-ink">{q.objective}</p>
        <p className="mt-0.5 text-xs text-faint">{QUESTION_TYPE_LABELS[q.type]}</p>
      </div>
      <span className="col-start-1 row-start-2 text-xs text-muted md:col-start-auto md:row-start-auto md:text-sm">
        {topicName(q.topic)}
        <span className="md:hidden">, {DIFFICULTY_LABELS[q.difficulty]}</span>
      </span>
      <span className="hidden text-sm text-muted md:block">{DIFFICULTY_LABELS[q.difficulty]}</span>
      <span
        className={cn(
          "col-start-1 row-start-3 flex items-center gap-1.5 text-xs md:col-start-auto md:row-start-auto md:text-sm",
          status === "correct" ? "text-success" : status === "missed" ? "text-xp" : "text-faint",
        )}
      >
        {status === "correct" && <Check size={14} aria-hidden="true" />}
        {status === "missed" && <span className="size-2 rounded-[2px] bg-xp-fill" aria-hidden="true" />}
        {STATUS_LABEL[status]}
      </span>
      <Button
        size="sm"
        variant="secondary"
        onClick={onTry}
        className="col-start-2 row-span-3 row-start-1 self-center md:col-start-auto md:row-span-1 md:row-start-auto"
        aria-label={`Try: ${q.objective}`}
      >
        Try
      </Button>
    </li>
  );
}
