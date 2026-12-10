import { z } from "zod";
import { isLocalDate } from "@/lib/dates";
import { LANGUAGE_IDS } from "@/content/languages";

/**
 * Persisted application state. Everything here is validated on load, so a
 * corrupted or hand-edited localStorage entry can't crash the app.
 * Statistics (XP, streaks, consistency) are deliberately NOT stored: they're
 * derived from these records so they can never drift out of sync.
 */

export const localDateSchema = z.string().refine(isLocalDate, "Expected YYYY-MM-DD");
const isoSchema = z.string().min(1);
const idSchema = z.string().min(1).max(100);
export const languageSchema = z.enum(LANGUAGE_IDS);

export const weekdaySchema = z.union([
  z.literal(0), z.literal(1), z.literal(2), z.literal(3),
  z.literal(4), z.literal(5), z.literal(6),
]);

export const scheduleSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("daily") }),
  z.object({
    kind: z.literal("weekdays"),
    days: z.array(weekdaySchema).min(1).max(7),
  }),
  z.object({
    kind: z.literal("weeklyTarget"),
    timesPerWeek: z.number().int().min(1).max(7),
  }),
]);
export type Schedule = z.infer<typeof scheduleSchema>;

/** A schedule takes effect on `effectiveFrom`; earlier days keep older entries. */
export const scheduleEntrySchema = z.object({
  effectiveFrom: localDateSchema,
  schedule: scheduleSchema,
});
export type ScheduleEntry = z.infer<typeof scheduleEntrySchema>;

export const goalSchema = z.object({
  label: z.string().min(1).max(120),
  amount: z.number().positive().max(100_000).optional(),
});
export type Goal = z.infer<typeof goalSchema>;

export const HABIT_CATEGORIES = ["coding", "fitness", "reading", "custom"] as const;
export const habitCategorySchema = z.enum(HABIT_CATEGORIES);
export type HabitCategory = z.infer<typeof habitCategorySchema>;

export const HABIT_COLORS = ["teal", "blue", "violet", "amber", "rose", "slate"] as const;
export const habitColorSchema = z.enum(HABIT_COLORS);
export type HabitColor = z.infer<typeof habitColorSchema>;

export const HABIT_ICONS = [
  "code", "dumbbell", "book", "sparkles", "brush", "pen", "footprints", "brain", "music", "droplet",
] as const;
export const habitIconSchema = z.enum(HABIT_ICONS);
export type HabitIcon = z.infer<typeof habitIconSchema>;

/**
 * Sync metadata on records that can be edited or deleted. `rev` is a per-record logical counter (the
 * merge orders by it, not by clocks); `updatedAt` and `editedBy` only break ties. Optional so records
 * created by older versions still parse; the v3 migration fills them in.
 */
export const versionMetaSchema = z.object({
  rev: z.number().int().nonnegative().optional(),
  updatedAt: isoSchema.optional(),
  editedBy: z.string().max(100).optional(),
});
export type VersionMeta = z.infer<typeof versionMetaSchema>;

export const creditLevelSchema = z.enum(["none", "minimum", "full"]);
export type CreditLevel = z.infer<typeof creditLevelSchema>;

export const habitSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(60),
  description: z.string().max(280).optional(),
  category: habitCategorySchema,
  identity: z.string().max(140).optional(),
  icon: habitIconSchema,
  color: habitColorSchema,
  scheduleHistory: z.array(scheduleEntrySchema).min(1),
  minimumGoal: goalSchema,
  fullGoal: goalSchema.optional(),
  unit: z.string().max(20).optional(),
  /** Coding habits are completed automatically by challenges and sessions. */
  track: z.literal("coding").optional(),
  archived: z.boolean(),
  isExample: z.boolean(),
  notes: z.string().max(1000).optional(),
  createdAt: isoSchema,
  createdOn: localDateSchema,
  ...versionMetaSchema.shape,
});
export type Habit = z.infer<typeof habitSchema>;

export const completionLevelSchema = z.enum(["minimum", "full"]);
export type CompletionLevel = z.infer<typeof completionLevelSchema>;

/** Stored sources. Entry and session credit live on those records (see `credit.ts`). */
export const completionSourceSchema = z.enum(["manual", "challenge"]);
export type CompletionSource = z.infer<typeof completionSourceSchema>;

/** At most one completion per (habit, date, source). The effective level is the max. */
export const completionSchema = z.object({
  id: idSchema,
  habitId: idSchema,
  date: localDateSchema,
  level: completionLevelSchema,
  source: completionSourceSchema,
  quantity: z.number().nonnegative().max(100_000).optional(),
  note: z.string().max(500).optional(),
  createdAt: isoSchema,
  updatedAt: isoSchema,
  rev: versionMetaSchema.shape.rev,
  editedBy: versionMetaSchema.shape.editedBy,
});
export type Completion = z.infer<typeof completionSchema>;

export const answerSchema = z.object({
  questionId: idSchema,
  selectedOptionId: z.string().min(1).max(20),
  correct: z.boolean(),
  answeredAt: isoSchema,
});
export type Answer = z.infer<typeof answerSchema>;

export const challengeKindSchema = z.enum(["daily", "practice", "review"]);
export type ChallengeKind = z.infer<typeof challengeKindSchema>;

export const challengeAttemptSchema = z.object({
  /** Daily attempts use a deterministic id (`daily:java:2026-01-31`) so a day can only be rewarded once. */
  id: idSchema,
  kind: challengeKindSchema,
  date: localDateSchema,
  language: languageSchema,
  questionIds: z.array(idSchema).min(1).max(20),
  answers: z.array(answerSchema),
  startedAt: isoSchema,
  completedAt: isoSchema.optional(),
  /** Question bank version the attempt was generated from. */
  contentVersion: z.number().int().positive(),
});
export type ChallengeAttempt = z.infer<typeof challengeAttemptSchema>;

export const SESSION_ACTIVITY_TYPES = [
  "tutorial", "exercise", "project", "interview", "debugging", "docs", "review",
] as const;
export const sessionActivitySchema = z.enum(SESSION_ACTIVITY_TYPES);
export type SessionActivity = z.infer<typeof sessionActivitySchema>;

export const codingSessionSchema = z.object({
  id: idSchema,
  date: localDateSchema,
  durationMinutes: z.number().int().min(1).max(24 * 60),
  activity: sessionActivitySchema,
  project: z.string().max(80).optional(),
  topic: z.string().max(80).optional(),
  notes: z.string().max(1000).optional(),
  language: languageSchema.optional(),
  /** What the user said this session counts as; credit is the level it earned (frozen after the window). */
  counts: creditLevelSchema.optional(),
  credit: creditLevelSchema.optional(),
  createdAt: isoSchema,
  ...versionMetaSchema.shape,
});
export type CodingSession = z.infer<typeof codingSessionSchema>;

/** A journal entry: optional detail about doing a habit on a day. Several per day are allowed. */
export const habitEntrySchema = z.object({
  id: idSchema,
  habitId: idSchema,
  date: localDateSchema,
  quantity: z.number().nonnegative().max(100_000).optional(),
  durationMinutes: z.number().int().min(1).max(24 * 60).optional(),
  /** Reading: book · fitness: workout type · custom: label. */
  title: z.string().max(80).optional(),
  /** Reading: chapter or section. */
  detail: z.string().max(80).optional(),
  note: z.string().max(1000).optional(),
  counts: creditLevelSchema,
  credit: creditLevelSchema,
  createdAt: isoSchema,
  rev: z.number().int().positive(),
  updatedAt: isoSchema,
  editedBy: z.string().min(1).max(100),
});
export type HabitEntry = z.infer<typeof habitEntrySchema>;

export const tombstoneKindSchema = z.enum(["entry", "session", "habit", "completion"]);
export type TombstoneKind = z.infer<typeof tombstoneKindSchema>;

/** Marks a deleted record so the deletion syncs instead of the record reappearing. */
export const tombstoneSchema = z.object({
  kind: tombstoneKindSchema,
  /** Record id, or `habitId|date|source` for completions. */
  key: z.string().min(1).max(220),
  rev: z.number().int().nonnegative(),
  deletedAt: isoSchema,
  editedBy: z.string().max(100),
});
export type Tombstone = z.infer<typeof tombstoneSchema>;

export const CAREER_GOALS = [
  "first-job", "better-job", "interviews", "school", "level-up", "curious",
] as const;
export const careerGoalSchema = z.enum(CAREER_GOALS);
export type CareerGoal = z.infer<typeof careerGoalSchema>;

export const profileSchema = z.object({
  displayName: z.string().max(40).optional(),
  timeZone: z.string().min(1).max(64),
  weekStartsOn: weekdaySchema,
  onboardingCompleted: z.boolean(),
  careerGoal: careerGoalSchema.optional(),
  /** The language the daily challenge and learning path use. */
  language: languageSchema,
  /** When the language was last changed (free plans can switch once a week). */
  languageChangedOn: localDateSchema.optional(),
  /** Topic ids the user is currently studying. Empty = everything they've unlocked. */
  learningTopics: z.array(z.string().max(40)).max(100),
  dailyMinutes: z.number().int().min(5).max(240),
  theme: z.enum(["system", "light", "dark"]),
  createdAt: isoSchema,
});
export type Profile = z.infer<typeof profileSchema>;

export const questionReportSchema = z.object({
  id: idSchema,
  questionId: idSchema,
  contentVersion: z.number().int().positive(),
  reason: z.enum(["incorrect", "unclear", "typo", "other"]),
  note: z.string().max(500).optional(),
  createdAt: isoSchema,
});
export type QuestionReport = z.infer<typeof questionReportSchema>;

/** A running or paused focus timer. Time is tracked with timestamps, so it survives refreshes and background tabs. */
export const focusTimerSchema = z.object({
  startedAt: isoSchema,
  /** Local date the session belongs to. */
  startDate: localDateSchema,
  plannedMinutes: z.number().int().min(1).max(240),
  /** Time accumulated in earlier running stretches (before the latest pause). */
  accumulatedMs: z.number().nonnegative(),
  /** Set while running; absent while paused. */
  runningSince: isoSchema.optional(),
  activity: sessionActivitySchema,
  project: z.string().max(80).optional(),
});
export type FocusTimer = z.infer<typeof focusTimerSchema>;

/** v2: languages beyond Java. v1 data is valid v2 data (the migration is a no-op). */
export const STATE_VERSION = 3 as const;

export const appStateSchema = z.object({
  version: z.literal(STATE_VERSION),
  profile: profileSchema,
  habits: z.array(habitSchema),
  completions: z.array(completionSchema),
  attempts: z.array(challengeAttemptSchema),
  sessions: z.array(codingSessionSchema),
  entries: z.array(habitEntrySchema),
  tombstones: z.array(tombstoneSchema),
  reports: z.array(questionReportSchema),
  /** Optional so state saved before the timer existed still loads unchanged. */
  timer: focusTimerSchema.optional(),
});
export type AppState = z.infer<typeof appStateSchema>;
