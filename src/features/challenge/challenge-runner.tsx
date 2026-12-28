"use client";

import { ArrowRight, Check, CircleCheck, Flag, Lightbulb, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { getQuestion } from "@/content/bank";
import { topicName } from "@/content/topics";
import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, type Question } from "@/content/schema";
import { Button, ButtonLink } from "@/components/ui/button";
import { Bit } from "@/components/brand/bit";
import { Dialog } from "@/components/ui/dialog";
import { BitProgress, Card, Pill, inputClass } from "@/components/ui/primitives";
import { attemptScore, optionOrder } from "@/domain/challenge";
import { lessonTopicOf } from "@/domain/path";
import { isReviewIn } from "@/domain/review";
import { skillMapFor } from "@/domain/skill-map";
import { BitMarker, STANDING_LABEL } from "@/features/map/standing";
import { languageName } from "@/content/languages";
import { TOPIC_BY_ID } from "@/content/topics";
import { dailyAttempt, reportQuestion, startDailyChallenge, submitAnswer } from "@/domain/state";
import type { AppState, ChallengeAttempt } from "@/domain/types";
import { dailyChallengeXp, XP_RULES } from "@/domain/xp";
import { cn } from "@/lib/cn";
import { dispatch, useStore, useToday } from "@/store/app-store";
import { submitFeedback } from "@/sync/engine";
import { CodeBlock, CodeText } from "../code/code-block";
import { usePracticeStarter } from "../practice/use-practice";

export function ChallengePage() {
  const snap = useStore();
  const state = snap.status === "ready" ? snap.state : null;
  const clock = useToday(state);
  const params = useSearchParams();
  const isDaily = params.get("daily") === "1";
  const attemptParam = params.get("attempt");

  // Starting the daily challenge is idempotent: one attempt per local date.
  useEffect(() => {
    if (state && isDaily && clock && !dailyAttempt(state, clock.today)) {
      dispatch((s, ctx) => startDailyChallenge(s, ctx));
    }
  }, [state, isDaily, clock]);

  if (!state || !clock) return null;
  const attempt = isDaily ? dailyAttempt(state, clock.today) : state.attempts.find((a) => a.id === attemptParam);

  if (!attempt) {
    if (isDaily) return null; // being created
    return (
      <Card className="text-center">
        <p className="text-muted">That practice session doesn&apos;t exist on this device.</p>
        <ButtonLink href="/practice" className="mt-4">
          Go to Practice
        </ButtonLink>
      </Card>
    );
  }
  return <Runner key={attempt.id} attempt={attempt} state={state} />;
}

function firstUnanswered(attempt: ChallengeAttempt): string | null {
  return attempt.questionIds.find((id) => !attempt.answers.some((a) => a.questionId === id)) ?? null;
}

function Runner({ attempt, state }: { attempt: ChallengeAttempt; state: AppState }) {
  // The question on screen. Stays put after answering so feedback can be read.
  const [showing, setShowing] = useState<string | null>(() => firstUnanswered(attempt));
  const [selected, setSelected] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const question = showing ? getQuestion(showing) : undefined;
  const answer = attempt.answers.find((a) => a.questionId === showing);
  const index = showing ? attempt.questionIds.indexOf(showing) : attempt.questionIds.length;
  const total = attempt.questionIds.length;
  const answeredCount = attempt.answers.length;

  useEffect(() => {
    if (answer) feedbackRef.current?.focus();
  }, [answer]);

  function submit() {
    if (!question || !selected || answer) return;
    dispatch((s, ctx) => submitAnswer(s, attempt.id, question.id, selected, ctx));
  }

  function next() {
    setSelected(null);
    setShowing(firstUnanswered(attempt));
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  // Keyboard: 1–4 pick an answer, Enter checks / continues.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (reportOpen || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, dialog")) return;
      if (!question) return;
      const n = Number(e.key);
      if (!answer && n >= 1 && n <= question.options.length) {
        setSelected(optionOrder(attempt.id, question.id, question.options)[n - 1].id);
      } else if (e.key === "Enter" && !target.closest("button, a")) {
        e.preventDefault();
        if (answer) next();
        else submit();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!showing || !question) return <Summary attempt={attempt} state={state} />;

  const options = optionOrder(attempt.id, question.id, question.options);
  const lessonTopic = lessonTopicOf(attempt.id);
  const title =
    attempt.kind === "daily" ? "Daily challenge" : attempt.kind === "review" ? "Mistake review" : lessonTopic ? `${topicName(lessonTopic)} lesson` : "Practice";

  // With code, desktop puts the code pane and the question side by side; phones stack them.
  const split = !!question.code;
  const right = split ? "lg:col-start-2" : undefined;

  return (
    // On phones the runner fills the screen so the action bar sits at the bottom, within thumb reach.
    <div className={cn("mx-auto flex min-h-[calc(100dvh-max(1.25rem,env(safe-area-inset-top)))] w-full flex-col gap-5 sm:min-h-0", split ? "max-w-2xl lg:max-w-6xl" : "max-w-2xl")}>
      <div className="flex items-center gap-3">
        <Link href={attempt.kind === "daily" ? "/today" : "/practice"} className="-m-1.5 rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-ink" aria-label="Exit challenge (progress is saved)">
          <X size={20} aria-hidden="true" />
        </Link>
        <div className="flex-1">
          <BitProgress total={total} filled={answeredCount} current={index} label={`${title}: ${answeredCount} of ${total} answered`} />
        </div>
        <span className="font-pixel text-base text-muted" aria-hidden="true">
          {index + 1}/{total}
        </span>
      </div>

      <div
        className={cn(
          "flex flex-1 flex-col gap-5",
          split && "lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr] lg:gap-x-10 lg:gap-y-5",
        )}
      >
        <div className={cn("flex flex-wrap items-center gap-2", right)}>
          <Pill tone="accent">{topicName(question.topic)}</Pill>
          <Pill>{languageName(question.language)}</Pill>
          <Pill>{DIFFICULTY_LABELS[question.difficulty]}</Pill>
          {isReviewIn(state.attempts, attempt, question.id) && (
            <Pill tone="xp">
              <RotateCcw size={12} aria-hidden="true" /> Review
            </Pill>
          )}
          <span className="text-xs font-medium text-faint">{QUESTION_TYPE_LABELS[question.type]}</span>
        </div>

        <h1 ref={headingRef} tabIndex={-1} className={cn("font-display text-xl font-semibold leading-snug tracking-tight text-ink outline-none sm:text-[1.35rem]", right)}>
          <span className="sr-only">
            Question {index + 1} of {total}.{" "}
          </span>
          {question.prompt}
        </h1>

        {question.code && (
          <CodeBlock
            code={question.code}
            language={question.language}
            title={languageName(question.language)}
            lineNumbers
            className="lg:sticky lg:top-8 lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:self-start"
          />
        )}

        <fieldset className={right}>
          <legend className="sr-only">Choose an answer. Press 1 to {options.length} to select, Enter to check.</legend>
          <div role="radiogroup" aria-label="Answers" className="flex flex-col gap-2.5">
            {options.map((o, i) => (
              <OptionButton
                key={o.id}
                index={i}
                text={o.text}
                code={!!question.codeOptions}
                selected={(answer?.selectedOptionId ?? selected) === o.id}
                state={!answer ? "idle" : o.id === question.correctOptionId ? "correct" : o.id === answer.selectedOptionId ? "wrong" : "dim"}
                disabled={!!answer}
                onSelect={() => setSelected(o.id)}
              />
            ))}
          </div>
        </fieldset>

        {answer ? (
          <div ref={feedbackRef} tabIndex={-1} role="status" className={cn("animate-rise-in mt-auto outline-none sm:mt-0", right)}>
            <Feedback question={question} correct={answer.correct} />
            <div className="sticky bottom-0 z-10 -mx-4 mt-4 flex items-center justify-between gap-3 border-t border-line bg-bg/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
              <button type="button" onClick={() => setReportOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-medium text-faint hover:text-ink">
                <Flag size={13} aria-hidden="true" /> Report a problem
              </button>
              <Button size="lg" onClick={next}>
                {firstUnanswered(attempt) ? "Continue" : "See results"} <ArrowRight size={18} aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : (
          <div className={cn("sticky bottom-0 z-10 -mx-4 mt-auto flex justify-end self-stretch border-t border-line bg-bg/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mx-0 sm:mt-0 sm:self-auto sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none", right, split && "lg:self-start")}>
            <Button size="lg" onClick={submit} disabled={!selected} className="w-full sm:w-auto">
              Check answer
            </Button>
          </div>
        )}
      </div>

      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} questionId={question.id} />
    </div>
  );
}

function OptionButton({
  index,
  text,
  code,
  selected,
  state,
  disabled,
  onSelect,
}: {
  index: number;
  text: string;
  code: boolean;
  selected: boolean;
  state: "idle" | "correct" | "wrong" | "dim";
  disabled: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onSelect}
      className={cn(
        "group flex min-h-13 w-full items-start gap-3 rounded-[var(--radius-md)] border-2 px-3.5 py-3 text-left transition-[border-color,background-color] duration-[var(--dur-fast)]",
        state === "idle" && (selected ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-line-strong"),
        state === "correct" && "border-success bg-success-soft",
        state === "wrong" && "border-danger bg-danger-soft",
        state === "dim" && "border-line bg-surface opacity-60",
        disabled && "cursor-default",
      )}
    >
      <span
        className={cn(
          "mt-px grid size-6 shrink-0 place-items-center rounded-[5px] border text-xs font-bold",
          state === "correct" ? "border-success bg-accent-fill text-accent-ink" : state === "wrong" ? "border-danger bg-danger text-white" : selected ? "border-accent bg-accent-fill text-accent-ink" : "border-line-strong text-muted",
        )}
        aria-hidden="true"
      >
        {state === "correct" ? <Check size={14} /> : state === "wrong" ? <X size={14} /> : index + 1}
      </span>
      <span className="min-w-0 flex-1 overflow-x-auto pt-0.5 text-[0.95rem] text-ink">{code ? <CodeText text={text} /> : text}</span>
      {state === "correct" && <span className="sr-only">(correct answer)</span>}
      {state === "wrong" && <span className="sr-only">(your answer, incorrect)</span>}
    </button>
  );
}

function Feedback({ question, correct }: { question: Question; correct: boolean }) {
  return (
    <div className={cn("rounded-[var(--radius-lg)] border p-4", correct ? "border-success/40 bg-success-soft" : "border-line bg-surface")}>
      <p className={cn("flex items-center gap-2 font-display font-semibold", correct ? "text-success" : "text-ink")}>
        {correct ? <CircleCheck size={18} aria-hidden="true" /> : <Lightbulb size={18} className="text-xp" aria-hidden="true" />}
        {correct ? "Correct!" : "Not quite. Here's what's going on:"}
      </p>
      <p className="mt-2 text-[0.95rem] leading-relaxed text-ink/90">{question.explanation}</p>
      <p className="mt-2 text-xs text-muted">Takeaway: {question.objective}</p>
    </div>
  );
}

function Summary({ attempt, state }: { attempt: ChallengeAttempt; state: AppState }) {
  const { correct, total } = attemptScore(attempt);
  const mistakes = attempt.answers.filter((a) => !a.correct);
  const isDaily = attempt.kind === "daily";
  const practiceToday = state.attempts.filter((a) => a.kind !== "daily" && a.date === attempt.date && a.completedAt);
  const practiceRank = practiceToday.findIndex((a) => a.id === attempt.id);
  const xp = isDaily ? dailyChallengeXp(correct) : practiceRank >= 0 && practiceRank < XP_RULES.practiceSessionsPerDay ? XP_RULES.practiceSession : 0;

  const lessonTopic = lessonTopicOf(attempt.id);
  const lessonLanguage = lessonTopic ? TOPIC_BY_ID.get(lessonTopic)?.language : undefined;
  const skill =
    lessonTopic && lessonLanguage
      ? skillMapFor(lessonLanguage, state.attempts).nodes.find((n) => n.id === lessonTopic)
      : undefined;

  const clock = useToday(state);
  const { start: review } = usePracticeStarter(state, clock?.today ?? attempt.date);


  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 pt-4 text-center">
      <Bit mood={correct === total ? "cheer" : "happy"} size={72} />
      <div className="flex gap-1.5" aria-hidden="true">
        {attempt.questionIds.map((qid, i) => {
          const a = attempt.answers.find((x) => x.questionId === qid);
          return (
            <span
              key={qid}
              className={cn("animate-bit-pop block size-7 rounded-[5px]", a?.correct ? "bg-accent-fill" : "border-2 border-accent-fill bg-accent-soft")}
              style={{ animationDelay: `${i * 70}ms` }}
            />
          );
        })}
      </div>
      <div>
        <p className="text-sm font-semibold text-accent">{isDaily ? "Daily challenge complete" : lessonTopic ? "Lesson complete" : "Session complete"}</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          {correct} of {total} correct
        </h1>
        <p className="mt-2 text-muted">
          {correct === total
            ? "Clean sweep. Nicely done."
            : correct >= total / 2
              ? "Solid work. The ones you missed will come back in a later challenge."
              : "Showing up is what counts. Every miss is now on your review list."}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {xp > 0 && <Pill tone="xp">+{xp} XP</Pill>}
        <Pill tone="accent">Coding minimum ✓</Pill>
      </div>

      {skill && (
        <Card className="w-full text-left">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-semibold text-ink">{skill.name}</h2>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-accent">
              <BitMarker standing={skill.standing} />
              {STANDING_LABEL[skill.standing]}
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">
            {skill.correct} of {skill.answered} answers correct across {skill.questionsSeen} of {skill.questionCount} questions.
          </p>
        </Card>
      )}

      {mistakes.length > 0 && (
        <Card className="w-full text-left">
          <h2 className="font-display text-sm font-semibold text-ink">To review</h2>
          <ul className="mt-2 flex flex-col gap-1.5">
            {mistakes.map((m) => {
              const q = getQuestion(m.questionId);
              return q ? (
                <li key={m.questionId} className="text-sm text-muted">
                  <span className="font-medium text-ink">{topicName(q.topic)}:</span> {q.objective}
                </li>
              ) : null;
            })}
          </ul>
        </Card>
      )}

      <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        {mistakes.length > 0 && !skill && (
          <Button variant="secondary" size="lg" onClick={() => review({ kind: "review" })}>
            <RotateCcw size={17} aria-hidden="true" /> Review mistakes now
          </Button>
        )}
        {skill ? (
          <>
            <ButtonLink href="/practice" size="lg" variant="secondary">
              Back to path
            </ButtonLink>
            {skill.standing !== "strong" && (
              <Button size="lg" onClick={() => review({ kind: "lesson", topic: skill.id })}>
                Keep going <ArrowRight size={18} aria-hidden="true" />
              </Button>
            )}
          </>
        ) : null}
        {(!skill || skill.standing === "strong") && (
          <ButtonLink href="/today" size="lg">
            Back to Today <ArrowRight size={18} aria-hidden="true" />
          </ButtonLink>
        )}
      </div>
    </div>
  );
}

function ReportDialog({ open, onClose, questionId }: { open: boolean; onClose: () => void; questionId: string }) {
  const [reason, setReason] = useState<"incorrect" | "unclear" | "typo" | "other">("incorrect");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const noteId = useId();

  function close() {
    setSent(false);
    setDelivered(false);
    setNote("");
    onClose();
  }

  return (
    <Dialog open={open} onClose={close} title="Report a problem with this question" description="Accurate content matters more than anything else here. Thanks for flagging it.">
      {sent ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ink" role="status">
            {delivered ? "Thanks! Your report was sent to the BitByBit team." : "Thanks! Your report is saved on this device, but we couldn't send it just now."}
          </p>
          <div className="flex justify-end">
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            dispatch((s, ctx) => reportQuestion(s, { questionId, reason, note: note.trim() || undefined }, ctx));
            // Also send it to the team (best effort; the local copy is kept either way).
            void submitFeedback({ kind: "bug", questionId, message: `[${reason}] ${note.trim() || "(no details)"}` }).then((r) => setDelivered(r.ok));
            setSent(true);
          }}
        >
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold">What&apos;s wrong?</legend>
            {(
              [
                ["incorrect", "The answer or explanation is wrong"],
                ["unclear", "The question is confusing"],
                ["typo", "Typo or formatting issue"],
                ["other", "Something else"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm">
                <input type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} className="accent-[var(--accent-fill)]" />
                {label}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={noteId} className="text-sm font-semibold">
              Details (optional)
            </label>
            <textarea id={noteId} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className={cn(inputClass, "h-20 resize-none py-2")} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit">Send report</Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
