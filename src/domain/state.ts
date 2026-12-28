import { PREREQUISITES } from "@/content/topic-graph";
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
} from "./challenge";
import { selectQuestions } from "./selection";
import { upsertCompletion } from "./completions";
import { applyDayCredit, BACKFILL_DAYS, dayLevel, inCreditWindow } from "./credit";
import { completionKey, knownRev, nextMeta, tombstoneFor } from "./versioning";
import { withScheduleChange } from "./schedule";
import { lessonAttemptPrefix, lessonQuestions } from "./path";
import {
  habitEntrySchema,
  codingSessionSchema,
  STATE_VERSION,
  type AppState,
  type CareerGoal,
  type ChallengeAttempt,
  type CodingSession,
  type CompletionLevel,
  type CreditLevel,
  type HabitEntry,
  type Tombstone,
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

export { BACKFILL_DAYS } from "./credit";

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
    ...nextMeta(0, ctx),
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

/** Log (or upgrade/downgrade) a manual completion. `null` undoes it (leaving a tombstone so the undo syncs). */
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
  const key = completionKey({ habitId, date, source: "manual" });
  const existing = state.completions.find((c) => c.habitId === habitId && c.date === date && c.source === "manual");
  const rev = knownRev(state, "completion", key, existing);
  if (level === null) {
    if (!existing) return state;
    return {
      ...state,
      completions: state.completions.filter((c) => c !== existing),
      tombstones: putTombstone(state.tombstones, tombstoneFor("completion", key, rev, ctx)),
    };
  }
  const completions = upsertCompletion(state.completions, {
    habitId,
    date,
    source: "manual",
    level,
    quantity: details.quantity,
    note: details.note,
    now: ctx.now,
    newId: ctx.newId,
  }).map((c) => (c.habitId === habitId && c.date === date && c.source === "manual" ? { ...c, rev: rev + 1, editedBy: ctx.deviceId } : c));
  return { ...state, completions, tombstones: state.tombstones.filter((t) => !(t.kind === "completion" && t.key === key)) };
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
    ...nextMeta(0, ctx),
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
        ...nextMeta(knownRev(state, "habit", h.id, h), ctx),
      };
    }),
  };
}

export function setHabitArchived(state: AppState, habitId: string, archived: boolean, ctx: ActionContext): AppState {
  return {
    ...state,
    habits: state.habits.map((h) => (h.id === habitId ? { ...h, archived, ...nextMeta(knownRev(state, "habit", h.id, h), ctx) } : h)),
  };
}

/** Permanently delete a habit and its history (journal included). The UI confirms first. */
export function deleteHabit(state: AppState, habitId: string, ctx: ActionContext): AppState {
  const habit = state.habits.find((h) => h.id === habitId);
  if (!habit || habit.track === "coding") return state;
  let tombstones = putTombstone(state.tombstones, tombstoneFor("habit", habitId, knownRev(state, "habit", habitId, habit), ctx));
  for (const e of state.entries.filter((x) => x.habitId === habitId)) {
    tombstones = putTombstone(tombstones, tombstoneFor("entry", e.id, knownRev(state, "entry", e.id, e), ctx));
  }
  for (const c of state.completions.filter((x) => x.habitId === habitId)) {
    const key = completionKey(c);
    tombstones = putTombstone(tombstones, tombstoneFor("completion", key, knownRev(state, "completion", key, c), ctx));
  }
  return {
    ...state,
    habits: state.habits.filter((h) => h.id !== habitId),
    completions: state.completions.filter((c) => c.habitId !== habitId),
    entries: state.entries.filter((e) => e.habitId !== habitId),
    tombstones,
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

function curriculum(language: LanguageId) {
  return { bank: questionsFor(language), topicOrder: availableTopics(language).map((t) => t.id), prerequisites: PREREQUISITES[language] };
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
    ...curriculum(language),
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
      ...curriculum(language),
      topics: mode.topics.filter((t) => inLanguage.has(t)),
      attempts: state.attempts,
      today: ctx.today,
      seed: id,
      count: PRACTICE_QUESTION_COUNT,
      maxReview: 0,
      maxPerTopic: PRACTICE_QUESTION_COUNT,
      stayOnTopics: true,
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
  language?: LanguageId;
  /** "Counts as" for the coding habit; defaults to Min. */
  counts?: CreditLevel;
}

/** Journal records may be dated any day up to today (rewards still follow the 7-day window). */
export const EARLIEST_LOG_DATE = "2000-01-01";
const loggable = (date: LocalDate, today: LocalDate) => date <= today && date >= EARLIEST_LOG_DATE;

export function addSession(state: AppState, draft: SessionDraft, ctx: ActionContext): AppState {
  if (!loggable(draft.date, ctx.today)) return state;
  const session: CodingSession = {
    ...draft,
    counts: draft.counts ?? "minimum",
    id: ctx.newId(),
    credit: "none",
    createdAt: ctx.now,
    ...nextMeta(0, ctx),
  };
  if (!codingSessionSchema.safeParse(session).success) return state;
  return creditSessionDay({ ...state, sessions: [...state.sessions, session] }, draft.date, ctx, session.id);
}

export function updateSession(state: AppState, sessionId: string, draft: SessionDraft, ctx: ActionContext): AppState {
  const old = state.sessions.find((x) => x.id === sessionId);
  if (!old || !loggable(draft.date, ctx.today)) return state;
  const moved = draft.date !== old.date;
  const updated: CodingSession = {
    id: old.id,
    createdAt: old.createdAt,
    ...draft,
    counts: draft.counts ?? "minimum",
    // A record moved to another day starts with no credit there, so re-dating can't create old credit.
    credit: moved ? "none" : old.credit,
    ...nextMeta(knownRev(state, "session", old.id, old), ctx),
  };
  if (!codingSessionSchema.safeParse(updated).success) return state;
  let next: AppState = { ...state, sessions: state.sessions.map((x) => (x.id === sessionId ? updated : x)) };
  next = creditSessionDay(next, draft.date, ctx, old.id);
  return moved ? creditSessionDay(next, old.date, ctx) : next;
}

export function deleteSession(state: AppState, sessionId: string, ctx: ActionContext): AppState {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) return state;
  return creditSessionDay(
    {
      ...state,
      sessions: state.sessions.filter((s) => s.id !== sessionId),
      tombstones: putTombstone(state.tombstones, tombstoneFor("session", session.id, knownRev(state, "session", session.id, session), ctx)),
    },
    session.date,
    ctx,
  );
}

/** Sessions on a date add up; reaching the full-goal minutes earns full credit for the day. */
function creditSessionDay(state: AppState, date: LocalDate, ctx: ActionContext, targetId?: string): AppState {
  const habit = codingHabit(state);
  const day = state.sessions.filter((s) => s.date === date);
  const credited: CodingSession[] = habit
    ? applyDayCredit(habit, day, date, ctx.today)
    : day.map((x) => (x.credit === "none" ? x : { ...x, credit: "none" as const }));
  return { ...state, sessions: replaceChanged(state.sessions, day, credited, ctx, targetId) };
}

// ---------------------------------------------------------------------------
// Journal entries
// ---------------------------------------------------------------------------

export interface EntryDraft {
  habitId: string;
  date: LocalDate;
  quantity?: number;
  durationMinutes?: number;
  title?: string;
  detail?: string;
  note?: string;
  counts: CreditLevel;
}

function cleanEntry(draft: EntryDraft) {
  const text = (v?: string) => (v?.trim() ? v.trim() : undefined);
  const num = (v?: number) => (v !== undefined && Number.isFinite(v) && v > 0 ? v : undefined);
  return {
    habitId: draft.habitId,
    date: draft.date,
    quantity: num(draft.quantity),
    durationMinutes: num(draft.durationMinutes) && Math.round(draft.durationMinutes!),
    title: text(draft.title),
    detail: text(draft.detail),
    note: text(draft.note),
    counts: draft.counts,
  };
}
const isEmptyEntry = (e: ReturnType<typeof cleanEntry>) =>
  e.quantity === undefined && e.durationMinutes === undefined && !e.title && !e.detail && !e.note;
const dropUndefined = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

export function addEntry(state: AppState, draft: EntryDraft, ctx: ActionContext): AppState {
  const habit = state.habits.find((h) => h.id === draft.habitId);
  const clean = cleanEntry(draft);
  if (!habit || habit.archived || !loggable(draft.date, ctx.today) || isEmptyEntry(clean)) return state;
  const entry: HabitEntry = dropUndefined({ ...clean, id: ctx.newId(), credit: "none" as const, createdAt: ctx.now, ...nextMeta(0, ctx) });
  if (!habitEntrySchema.safeParse(entry).success) return state; // never persist a state that can't be loaded
  return creditEntryDay({ ...state, entries: [...state.entries, entry] }, habit, draft.date, ctx, entry.id);
}

export function updateEntry(state: AppState, entryId: string, draft: EntryDraft, ctx: ActionContext): AppState {
  const old = state.entries.find((e) => e.id === entryId);
  const habit = old && state.habits.find((h) => h.id === old.habitId);
  const clean = cleanEntry({ ...draft, habitId: old?.habitId ?? draft.habitId });
  if (!old || !habit || !loggable(draft.date, ctx.today) || isEmptyEntry(clean)) return state;
  const moved = draft.date !== old.date;
  const updated: HabitEntry = dropUndefined({
    ...clean,
    id: old.id,
    createdAt: old.createdAt,
    // A record moved to another day starts with no credit there, so re-dating can't create old credit.
    credit: moved ? ("none" as const) : old.credit,
    ...nextMeta(knownRev(state, "entry", old.id, old), ctx),
  });
  if (!habitEntrySchema.safeParse(updated).success) return state;
  let next: AppState = { ...state, entries: state.entries.map((e) => (e.id === entryId ? updated : e)) };
  next = creditEntryDay(next, habit, draft.date, ctx, old.id);
  return moved ? creditEntryDay(next, habit, old.date, ctx) : next;
}

export function deleteEntry(state: AppState, entryId: string, ctx: ActionContext): AppState {
  const entry = state.entries.find((e) => e.id === entryId);
  if (!entry) return state;
  const next: AppState = {
    ...state,
    entries: state.entries.filter((e) => e.id !== entryId),
    tombstones: putTombstone(state.tombstones, tombstoneFor("entry", entry.id, knownRev(state, "entry", entry.id, entry), ctx)),
  };
  const habit = state.habits.find((h) => h.id === entry.habitId);
  return habit ? creditEntryDay(next, habit, entry.date, ctx) : next;
}

function creditEntryDay(state: AppState, habit: Habit, date: LocalDate, ctx: ActionContext, targetId?: string): AppState {
  const day = state.entries.filter((e) => e.habitId === habit.id && e.date === date);
  return { ...state, entries: replaceChanged(state.entries, day, applyDayCredit(habit, day, date, ctx.today), ctx, targetId) };
}

/** Swap in records whose credit changed, bumping their revision so the change syncs. */
const CREDIT_RANK: Record<CreditLevel, number> = { none: 0, minimum: 1, full: 2 };

/**
 * After a sync merge, raise in-window days whose records together now reach a higher goal (e.g. pages
 * logged on two devices that add up to Full). Raise-only and window-bound: it never lowers credit and
 * never touches days more than a week old. One record per day carries the raise (the smallest id, so
 * every device picks the same one). Returns the same state when nothing changes.
 */
export function settleCredit(state: AppState, ctx: ActionContext): AppState {
  const raise = <T extends { id: string; date: LocalDate; credit?: CreditLevel; rev?: number }>(records: T[], habit: Habit | undefined, all: T[]): T[] => {
    if (!habit) return all;
    const byDate = new Map<LocalDate, T[]>();
    for (const r of records) {
      if (!inCreditWindow(habit, r.date, ctx.today)) continue;
      const day = byDate.get(r.date);
      if (day) day.push(r);
      else byDate.set(r.date, [r]);
    }
    const changed = new Map<string, T>();
    for (const day of byDate.values()) {
      const level = dayLevel(habit, day);
      const best = day.reduce((m, r) => Math.max(m, CREDIT_RANK[r.credit ?? "none"]), 0);
      if (CREDIT_RANK[level] <= best) continue;
      const carrier = day.reduce((a, b) => (b.id < a.id ? b : a));
      changed.set(carrier.id, { ...carrier, credit: level, ...nextMeta(carrier.rev ?? 0, ctx) });
    }
    return changed.size ? all.map((x) => changed.get(x.id) ?? x) : all;
  };
  let entries = state.entries;
  for (const habit of state.habits) entries = raise(entries.filter((e) => e.habitId === habit.id), habit, entries);
  const sessions = raise(state.sessions, codingHabit(state), state.sessions);
  return entries === state.entries && sessions === state.sessions ? state : { ...state, entries, sessions };
}

function replaceChanged<T extends { id: string; credit?: CreditLevel; rev?: number }>(all: T[], before: T[], after: T[], ctx: ActionContext, targetId?: string): T[] {
  const changed = new Map<string, T>();
  before.forEach((b, i) => {
    // Only lowered credit needs to sync: the day's level is the max across records, so a raise already
    // lives on the record that caused it. Skipping raises keeps concurrent edits of siblings intact.
    if (after[i] !== b && (b.id === targetId || CREDIT_RANK[after[i].credit ?? "none"] < CREDIT_RANK[b.credit ?? "none"])) {
      changed.set(b.id, { ...after[i], ...nextMeta(b.rev ?? 0, ctx) });
    }
  });
  return changed.size ? all.map((x) => changed.get(x.id) ?? x) : all;
}

function putTombstone(list: Tombstone[], t: Tombstone): Tombstone[] {
  return [...list.filter((x) => !(x.kind === t.kind && x.key === t.key)), t];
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
