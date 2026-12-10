import { addDays, diffDays, type LocalDate, type Weekday } from "@/lib/dates";
import { TOPIC_BY_ID } from "@/content/topics";
import { CONTENT_VERSION, availableTopics, getQuestion, questionsFor } from "@/content/bank";
import type { LanguageId } from "@/content/languages";
import {
  answerQuestion,
  createAttempt,
  dailyAttemptId,
  DAILY_QUESTION_COUNT,
  mistakeQuestionIds,
  PRACTICE_QUESTION_COUNT,
  selectQuestions,
} from "./challenge";
import { upsertCompletion } from "./completions";
import { withScheduleChange } from "./schedule";
import { lessonAttemptPrefix, lessonQuestions } from "./path";
import {
  STATE_VERSION,
  type AppState,
  type CareerGoal,
  type ChallengeAttempt,
  type CodingSession,
  type CompletionLevel,
  type CreditLevel,
  type Goal,
  type Habit,
  type HabitCategory,
  type HabitColor,
  type HabitIcon,
  type Schedule,
  type SessionActivity,
} from "./types";

/**
 * Pure state transitions. Each takes the current state plus an explicit
 * context (time, today, id generator) and returns a new state, which keeps
 * them deterministic and testable. The client store is a thin wrapper.
 */
export interface ActionContext {
  now: string; //     ISO instant
  today: LocalDate; // user's local date
  newId: () => string;
  /** Random id of this device (stored outside the synced state); breaks ties between concurrent edits. */
  deviceId: string;
}

/** How far back activity can be logged after the fact. */
export const BACKFILL_DAYS = 7;

export function createInitialState(now: string, timeZone: string): AppState {
  return {
    version: STATE_VERSION,
    profile: {
      timeZone,
      weekStartsOn: 1,
      onboardingCompleted: false,
      language: "java",
      learningTopics: [],
      dailyMinutes: 15,
      theme: "system",
      createdAt: now,
    },
    habits: [],
    completions: [],
    attempts: [],
    sessions: [],
    entries: [],
    tombstones: [],
    reports: [],
  };
}

// ---------------------------------------------------------------------------
// Onboarding
// ---------------------------------------------------------------------------

export interface OnboardingAnswers {
  displayName?: string;
  careerGoal?: CareerGoal;
  /** Defaults to Java. */
  language?: LanguageId;
  learningTopics: string[];
  dailyMinutes: number;
  identity?: string;
  codingSchedule: Schedule;
  /** Optional general habits to start with (customizable example habits). */
  extras: ("fitness" | "reading")[];
}

export const DEFAULT_CODING_IDENTITY = "I am becoming a better software engineer.";

/** Full-goal minutes for the coding habit based on the time the user has. */
export function fullCodingMinutes(dailyMinutes: number): number {
  return Math.max(15, Math.min(120, dailyMinutes));
}

export function completeOnboarding(state: AppState, answers: OnboardingAnswers, ctx: ActionContext): AppState {
  if (state.profile.onboardingCompleted) return state;

  const base = (overrides: Partial<Habit> & Pick<Habit, "name" | "category" | "icon" | "color" | "minimumGoal">): Habit => ({
    id: ctx.newId(),
    archived: false,
    isExample: false,
    createdAt: ctx.now,
    createdOn: ctx.today,
    scheduleHistory: [{ effectiveFrom: ctx.today, schedule: { kind: "daily" } }],
    ...overrides,
  });

  const fullMinutes = fullCodingMinutes(answers.dailyMinutes);
  const habits: Habit[] = [
    base({
      name: "Coding",
      category: "coding",
      track: "coding",
      icon: "code",
      color: "teal",
      identity: answers.identity?.trim() || DEFAULT_CODING_IDENTITY,
      minimumGoal: { label: "Complete the daily coding challenge" },
      fullGoal: { label: `Code for ${fullMinutes} minutes`, amount: fullMinutes },
      unit: "minutes",
      scheduleHistory: [{ effectiveFrom: ctx.today, schedule: answers.codingSchedule }],
    }),
  ];

  if (answers.extras.includes("fitness")) {
    habits.push(
      base({
        name: "Workout",
        category: "fitness",
        icon: "dumbbell",
        color: "amber",
        identity: "I am becoming a stronger and healthier person.",
        minimumGoal: { label: "Complete a short planned workout" },
        fullGoal: { label: "Complete a full workout" },
        scheduleHistory: [{ effectiveFrom: ctx.today, schedule: { kind: "weeklyTarget", timesPerWeek: 3 } }],
        isExample: true,
      }),
    );
  }
  if (answers.extras.includes("reading")) {
    habits.push(
      base({
        name: "Reading",
        category: "reading",
        icon: "book",
        color: "violet",
        identity: "I am becoming a consistent reader.",
        minimumGoal: { label: "Read two pages", amount: 2 },
        fullGoal: { label: "Read twenty pages", amount: 20 },
        unit: "pages",
        isExample: true,
      }),
    );
  }

  return {
    ...state,
    profile: {
      ...state.profile,
      displayName: answers.displayName?.trim() || undefined,
      careerGoal: answers.careerGoal,
      language: answers.language ?? state.profile.language,
      learningTopics: answers.learningTopics,
      dailyMinutes: answers.dailyMinutes,
      onboardingCompleted: true,
    },
    habits: [...state.habits, ...habits],
  };
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

export function codingHabit(state: AppState): Habit | undefined {
  return state.habits.find((h) => h.track === "coding" && !h.archived);
}

export function canLogOn(habit: Habit, date: LocalDate, today: LocalDate): boolean {
  if (date > today) return false;
  if (date < habit.createdOn) return false;
  return diffDays(date, today) <= BACKFILL_DAYS;
}

/** Log (or upgrade/downgrade) a manual completion. `null` undoes it. */
export function setManualCompletion(
  state: AppState,
  habitId: string,
  date: LocalDate,
  level: CompletionLevel | null,
  ctx: ActionContext,
  details: { quantity?: number; note?: string } = {},
): AppState {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit || habit.archived || !canLogOn(habit, date, ctx.today)) return state;
  return {
    ...state,
    completions: upsertCompletion(state.completions, {
      habitId,
      date,
      source: "manual",
      level,
      quantity: details.quantity,
      note: details.note,
      now: ctx.now,
      newId: ctx.newId,
    }),
  };
}

export interface HabitDraft {
  name: string;
  description?: string;
  category: HabitCategory;
  identity?: string;
  icon: HabitIcon;
  color: HabitColor;
  schedule: Schedule;
  minimumGoal: Goal;
  fullGoal?: Goal;
  unit?: string;
  notes?: string;
}

export function addHabit(state: AppState, draft: HabitDraft, ctx: ActionContext): AppState {
  const { schedule, ...rest } = draft;
  const habit: Habit = {
    ...rest,
    id: ctx.newId(),
    archived: false,
    isExample: false,
    createdAt: ctx.now,
    createdOn: ctx.today,
    scheduleHistory: [{ effectiveFrom: ctx.today, schedule }],
  };
  return { ...state, habits: [...state.habits, habit] };
}

/**
 * Edit a habit. A schedule change takes effect today, so past days keep
 * being judged by the schedule that applied at the time.
 */
export function updateHabit(state: AppState, habitId: string, draft: HabitDraft, ctx: ActionContext): AppState {
  return {
    ...state,
    habits: state.habits.map((h) => {
      if (h.id !== habitId) return h;
      const { schedule, ...rest } = draft;
      const current = h.scheduleHistory[h.scheduleHistory.length - 1].schedule;
      const scheduleChanged = JSON.stringify(current) !== JSON.stringify(schedule);
      return {
        ...h,
        ...rest,
        track: h.track,
        isExample: false,
        scheduleHistory: scheduleChanged ? withScheduleChange(h.scheduleHistory, schedule, ctx.today) : h.scheduleHistory,
      };
    }),
  };
}

export function setHabitArchived(state: AppState, habitId: string, archived: boolean): AppState {
  return { ...state, habits: state.habits.map((h) => (h.id === habitId ? { ...h, archived } : h)) };
}

/** Permanently delete a habit and its history. The UI confirms first. */
export function deleteHabit(state: AppState, habitId: string): AppState {
  return {
    ...state,
    habits: state.habits.filter((h) => h.id !== habitId),
    completions: state.completions.filter((c) => c.habitId !== habitId),
  };
}

// ---------------------------------------------------------------------------
// Challenges
// ---------------------------------------------------------------------------

/** Today's daily challenge, in whichever language it was started. At most one per local date. */
export function dailyAttempt(state: AppState, date: LocalDate): ChallengeAttempt | undefined {
  return state.attempts.find((a) => a.kind === "daily" && a.date === date);
}

/** The user's chosen topics that belong to `language`. Empty means all of them. */
export function topicsInLanguage(state: AppState, language: LanguageId): string[] {
  const ids = new Set(availableTopics(language).map((t) => t.id));
  return state.profile.learningTopics.filter((t) => ids.has(t));
}

/**
 * Start (or resume) today's daily challenge in the active language. Exactly one
 * per local date: switching language mid-day doesn't open a second, rewarded one.
 */
export function startDailyChallenge(state: AppState, ctx: ActionContext): AppState {
  if (dailyAttempt(state, ctx.today)) return state;
  const language = state.profile.language;
  const id = dailyAttemptId(language, ctx.today);
  const questionIds = selectQuestions({
    bank: questionsFor(language),
    topics: topicsInLanguage(state, language),
    attempts: state.attempts,
    today: ctx.today,
    seed: id,
    count: DAILY_QUESTION_COUNT,
  });
  const attempt = createAttempt({ id, kind: "daily", language, date: ctx.today, questionIds, now: ctx.now, contentVersion: CONTENT_VERSION });
  return { ...state, attempts: [...state.attempts, attempt] };
}

/** Start a practice session for specific topics, or a review of past mistakes. Returns the new attempt id. */
export function startPractice(
  state: AppState,
  mode:
    | { kind: "practice"; topics: string[] }
    | { kind: "review" }
    | { kind: "lesson"; topic: string }
    /** Specific questions picked from the library, in the active language. */
    | { kind: "pick"; questionIds: string[] },
  ctx: ActionContext,
): { state: AppState; attemptId: string | null } {
  const id =
    mode.kind === "lesson" ? `${lessonAttemptPrefix(mode.topic)}${ctx.newId()}` : `${mode.kind === "pick" ? "practice" : mode.kind}:${ctx.newId()}`;
  const language = mode.kind === "lesson" ? (getTopicLanguage(mode.topic) ?? state.profile.language) : state.profile.language;
  const bank = questionsFor(language);
  let questionIds: string[];
  if (mode.kind === "pick") {
    questionIds = [...new Set(mode.questionIds)].filter((q) => getQuestion(q)?.language === language).slice(0, PRACTICE_QUESTION_COUNT);
  } else if (mode.kind === "lesson") {
    questionIds = lessonQuestions({ bank, topic: mode.topic, attempts: state.attempts, seed: id });
  } else if (mode.kind === "review") {
    questionIds = mistakeQuestionIds(state.attempts)
      .filter((q) => getQuestion(q)?.language === language)
      .slice(0, PRACTICE_QUESTION_COUNT);
  } else {
    const inLanguage = new Set(availableTopics(language).map((t) => t.id));
    questionIds = selectQuestions({
      bank,
      topics: mode.topics.filter((t) => inLanguage.has(t)),
      attempts: state.attempts,
      today: ctx.today,
      seed: id,
      count: PRACTICE_QUESTION_COUNT,
      maxReview: 0,
      maxPerTopic: PRACTICE_QUESTION_COUNT,
    });
  }
  if (questionIds.length === 0) return { state, attemptId: null };
  const attempt = createAttempt({ id, kind: mode.kind === "review" ? "review" : "practice", language, date: ctx.today, questionIds, now: ctx.now, contentVersion: CONTENT_VERSION });
  return { state: { ...state, attempts: [...state.attempts, attempt] }, attemptId: id };
}

/**
 * Answer a question in an attempt. When the attempt completes, the coding
 * habit is marked as minimum-completed for the attempt's date.
 */
export function submitAnswer(
  state: AppState,
  attemptId: string,
  questionId: string,
  optionId: string,
  ctx: ActionContext,
): AppState {
  const attempt = state.attempts.find((a) => a.id === attemptId);
  const question = getQuestion(questionId);
  if (!attempt || !question) return state;

  const updated = answerQuestion(attempt, question, optionId, ctx.now);
  if (updated === attempt) return state;

  let next: AppState = { ...state, attempts: state.attempts.map((a) => (a.id === attemptId ? updated : a)) };
  if (updated.completedAt) next = syncChallengeCompletion(next, updated.date, ctx);
  return next;
}

function syncChallengeCompletion(state: AppState, date: LocalDate, ctx: ActionContext): AppState {
  const habit = codingHabit(state);
  if (!habit || date < habit.createdOn) return state;
  const completedAny = state.attempts.some((a) => a.date === date && a.completedAt);
  return {
    ...state,
    completions: upsertCompletion(state.completions, {
      habitId: habit.id,
      date,
      source: "challenge",
      level: completedAny ? "minimum" : null,
      now: ctx.now,
      newId: ctx.newId,
    }),
  };
}

// ---------------------------------------------------------------------------
// Coding sessions
// ---------------------------------------------------------------------------

export interface SessionDraft {
  date: LocalDate;
  durationMinutes: number;
  activity: SessionActivity;
  project?: string;
  topic?: string;
  notes?: string;
}

export function addSession(state: AppState, draft: SessionDraft, ctx: ActionContext): AppState {
  if (draft.date > ctx.today || diffDays(draft.date, ctx.today) > BACKFILL_DAYS) return state;
  const session: CodingSession = {
    ...draft,
    id: ctx.newId(),
    counts: "minimum",
    credit: "none",
    createdAt: ctx.now,
    rev: 1,
    updatedAt: ctx.now,
    editedBy: ctx.deviceId,
  };
  return creditSessionDay({ ...state, sessions: [...state.sessions, session] }, draft.date, ctx);
}

export function deleteSession(state: AppState, sessionId: string, ctx: ActionContext): AppState {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) return state;
  return creditSessionDay(
    { ...state, sessions: state.sessions.filter((s) => s.id !== sessionId) },
    session.date,
    ctx,
  );
}

/** Sessions on a date add up; reaching the full-goal minutes earns full credit for the day. */
function creditSessionDay(state: AppState, date: LocalDate, ctx: ActionContext): AppState {
  const habit = codingHabit(state);
  const day = state.sessions.filter((s) => s.date === date);
  const minutes = day.reduce((sum, s) => sum + s.durationMinutes, 0);
  const threshold = habit?.fullGoal?.amount ?? 45;
  const level: CreditLevel = !habit || date < habit.createdOn || minutes === 0 ? "none" : minutes >= threshold ? "full" : "minimum";
  return {
    ...state,
    sessions: state.sessions.map((s) =>
      s.date !== date || s.credit === level ? s : { ...s, credit: level, rev: (s.rev ?? 0) + 1, updatedAt: ctx.now, editedBy: ctx.deviceId },
    ),
  };
}

// ---------------------------------------------------------------------------
// Profile & feedback
// ---------------------------------------------------------------------------

export function updateProfile(
  state: AppState,
  patch: Partial<Pick<AppState["profile"], "displayName" | "theme" | "learningTopics" | "dailyMinutes" | "timeZone" | "careerGoal">> & {
    weekStartsOn?: Weekday;
  },
): AppState {
  return { ...state, profile: { ...state.profile, ...patch } };
}

/** Free plans can change language once per this many days. Pro can switch any time. */
export const FREE_LANGUAGE_SWITCH_DAYS = 7;

/** The first date a free user may switch language again, or null if they can now. */
export function nextLanguageSwitch(state: AppState, today: LocalDate, pro: boolean): LocalDate | null {
  const last = state.profile.languageChangedOn;
  if (pro || !last) return null;
  const elapsed = diffDays(last, today);
  return elapsed >= FREE_LANGUAGE_SWITCH_DAYS ? null : addDays(last, FREE_LANGUAGE_SWITCH_DAYS);
}

/** Change the active language. Progress in every language is kept. */
export function setLanguage(state: AppState, language: LanguageId, ctx: ActionContext, pro: boolean): AppState {
  if (state.profile.language === language) return state;
  if (nextLanguageSwitch(state, ctx.today, pro)) return state;
  return { ...state, profile: { ...state.profile, language, languageChangedOn: ctx.today } };
}

export function reportQuestion(
  state: AppState,
  report: { questionId: string; reason: "incorrect" | "unclear" | "typo" | "other"; note?: string },
  ctx: ActionContext,
): AppState {
  return {
    ...state,
    reports: [...state.reports, { ...report, id: ctx.newId(), contentVersion: CONTENT_VERSION, createdAt: ctx.now }],
  };
}

function getTopicLanguage(topic: string): LanguageId | undefined {
  return TOPIC_BY_ID.get(topic)?.language;
}
