"use client";

import { ArrowRight, ChevronDown, Code, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { QUESTIONS, availableTopics, getQuestion, questionsFor } from "@/content/bank";
import { STUDY_PLAN_DESCRIPTIONS } from "@/content/study-plans";
import { LANGUAGES } from "@/content/languages";
import { topicName } from "@/content/topics";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, Pill, SectionTitle } from "@/components/ui/primitives";
import { attemptScore, mistakeQuestionIds, topicPerformance, type TopicStanding } from "@/domain/challenge";
import { questionRows, studyPlans } from "@/domain/library";
import { learningPath, lessonTopicOf } from "@/domain/path";
import { skillMapFor } from "@/domain/skill-map";
import { PLAN } from "@/domain/plan";
import { dailyAttempt, topicsInLanguage } from "@/domain/state";
import type { AppState } from "@/domain/types";
import { formatDate, type LocalDate } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { useStore, useToday } from "@/store/app-store";
import { LanguageSwitcher } from "./language-switcher";
import { LearningPathView } from "./learning-path";
import { QuestionList, StudyPlans } from "./library";
import { Tabs } from "@/components/ui/tabs";
import { usePracticeStarter } from "./use-practice";

const STANDING: Record<TopicStanding, { label: string; tone: "neutral" | "accent" | "xp" | "warning" }> = {
  new: { label: "Not started", tone: "neutral" },
  learning: { label: "Learning", tone: "warning" },
  building: { label: "Building", tone: "xp" },
  strong: { label: "Strong", tone: "accent" },
};

export function PracticeView() {
  const snap = useStore();
  const state = snap.status === "ready" ? snap.state : null;
  const clock = useToday(state);
  if (!state || !clock) return null;
  return <Practice key={state.profile.language} state={state} today={clock.today} />;
}

function Practice({ state, today }: { state: AppState; today: LocalDate }) {
  const language = state.profile.language;
  const lang = LANGUAGES[language];
  // Keyed by language below, so switching resets the picked topics.
  const [picked, setPicked] = useState<string[]>(() => topicsInLanguage(state, language));
  const perf = useMemo(() => topicPerformance(state.attempts, QUESTIONS), [state.attempts]);
  const map = useMemo(() => skillMapFor(language, state.attempts), [state.attempts, language]);
  const path = useMemo(() => learningPath(map), [map]);
  const mistakes = mistakeQuestionIds(state.attempts).filter((id) => getQuestion(id)?.language === language);
  const daily = dailyAttempt(state, today);
  const history = [...state.attempts].filter((a) => a.completedAt).sort((a, b) => (a.completedAt! < b.completedAt! ? 1 : -1)).slice(0, 8);
  const { start, remaining, plan } = usePracticeStarter(state, today);

  const plans = useMemo(() => studyPlans(map, STUDY_PLAN_DESCRIPTIONS[language]), [map, language]);
  const rows = useMemo(() => questionRows(questionsFor(language), state.attempts), [state.attempts, language]);
  const lesson = (topic: string) => start({ kind: "lesson", topic });

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Practice</h1>
        <p className="mt-1 text-muted">
          {lang.name}, five questions at a time. {path.strongSkills} of {path.totalSkills} topics strong.
        </p>
      </header>

      <LanguageSwitcher state={state} today={today} pro={plan.pro} />

      {!plan.pro && (
        <p className="-mt-2 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] bg-surface-2 px-3.5 py-2.5 text-sm text-muted" role="status">
          <span>
            {remaining > 0
              ? `${remaining} of ${PLAN.free.practiceSessionsPerDay} free practice sessions left today. The daily challenge is always free.`
              : "You've used today's free practice sessions. They reset tomorrow, and the daily challenge is always free."}
          </span>
          <a href="/pricing" className="font-semibold text-accent hover:underline">
            Unlimited with Pro
          </a>
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col">
          <Pill tone="accent" className="self-start">
            <Code size={12} aria-hidden="true" /> Daily
          </Pill>
          <h2 className="mt-2 font-display text-lg font-semibold">Today&apos;s challenge</h2>
          <p className="mt-1 flex-1 text-sm text-muted">
            {daily?.completedAt
              ? `Done: ${attemptScore(daily).correct}/${attemptScore(daily).total} correct. A new set unlocks tomorrow.`
              : daily
                ? `In progress (${LANGUAGES[daily.language].name}).`
                : `Five ${lang.name} questions picked for your topics, plus one thing you missed recently.`}
          </p>
          <ButtonLink href="/challenge?daily=1" className="mt-4 self-start" variant={daily?.completedAt ? "secondary" : "primary"}>
            {daily?.completedAt ? "See results" : daily ? "Resume" : "Start"} <ArrowRight size={16} aria-hidden="true" />
          </ButtonLink>
        </Card>
        <Card className="flex flex-col">
          <Pill tone="xp" className="self-start">
            <RotateCcw size={12} aria-hidden="true" /> Review
          </Pill>
          <h2 className="mt-2 font-display text-lg font-semibold">Your mistakes</h2>
          <p className="mt-1 flex-1 text-sm text-muted">
            {mistakes.length === 0
              ? "Nothing to review. Questions you miss will show up here."
              : `${mistakes.length} question${mistakes.length === 1 ? "" : "s"} you haven't gotten right yet.`}
          </p>
          <Button className="mt-4 self-start" variant="secondary" disabled={mistakes.length === 0} onClick={() => start({ kind: "review" })}>
            Review {mistakes.length > 0 ? Math.min(5, mistakes.length) : ""} <ArrowRight size={16} aria-hidden="true" />
          </Button>
        </Card>
      </div>

      <section aria-label="Learn">
        <Tabs
          label="Ways to learn"
          tabs={[
            { id: "path", label: "Your path", panel: <LearningPathView path={path} onStart={lesson} /> },
            { id: "plans", label: "Study plans", panel: <StudyPlans plans={plans} onLesson={lesson} /> },
            {
              id: "questions",
              label: "Questions",
              panel: <QuestionList rows={rows} topics={availableTopics(language)} onPick={(questionIds) => start({ kind: "pick", questionIds })} />,
            },
          ]}
        />
      </section>

      <details className="group rounded-[var(--radius-lg)] border border-line bg-surface p-4 [&_summary::-webkit-details-marker]:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-display text-[0.95rem] font-semibold text-ink">
          Custom mix
          <ChevronDown size={18} className="text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
      <section aria-labelledby="topics-title" className="mt-4">
        <SectionTitle
          id="topics-title"
          action={
            <Button size="sm" onClick={() => start({ kind: "practice", topics: picked })}>
              Practice {picked.length === 0 ? "all topics" : `${picked.length} topic${picked.length === 1 ? "" : "s"}`}
            </Button>
          }
        >
          Topics
        </SectionTitle>
        <p className="-mt-1 mb-3 text-sm text-muted">Pick topics to practice. Standings are based on your recent answers.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {availableTopics(language).map((t) => {
            const p = perf.get(t.id);
            const standing = STANDING[p?.standing ?? "new"];
            const count = QUESTIONS.filter((q) => q.topic === t.id).length;
            const on = picked.includes(t.id);
            return (
              <li key={t.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(t.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-left transition-colors",
                    on ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-line-strong",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-ink">{t.name}</span>
                    <span className="block text-xs text-faint">
                      {count} questions{p ? ` · ${p.correct}/${p.answered} correct` : ""}
                    </span>
                  </span>
                  <Pill tone={standing.tone}>{standing.label}</Pill>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      </details>

      {history.length > 0 && (
        <section aria-labelledby="history-title">
          <SectionTitle id="history-title">Recent sessions</SectionTitle>
          <Card className="p-0">
            <ul className="divide-y divide-line">
              {history.map((a) => {
                const s = attemptScore(a);
                const topics = [...new Set(a.questionIds.map((id) => QUESTIONS.find((q) => q.id === id)?.topic).filter(Boolean))] as string[];
                return (
                  <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="font-medium capitalize text-ink">{attemptTitle(a)}</span>
                      <span className="block truncate text-xs text-faint">
                        {formatDate(a.date, { weekday: "short", month: "short", day: "numeric" })} · {topics.map(topicName).join(", ")}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold text-ink">
                      {s.correct}/{s.total}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </section>
      )}
    </div>
  );
}

function attemptTitle(a: { id: string; kind: string }): string {
  if (a.kind === "daily") return "Daily challenge";
  const lesson = lessonTopicOf(a.id);
  if (lesson) return "Lesson";
  return a.kind;
}
