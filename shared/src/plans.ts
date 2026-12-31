import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";

/**
 * The Education Plan: sessions for a learning goal placed in the learner's current week, and
 * the resources and certificates the learner kept from a plan's suggestions.
 *
 * Code owns the plan: the number of sessions, their durations, priority and placement follow
 * the rules below. A model only supplies wording (titles, outcomes, steps, deliverables) and
 * suggestions, which `readPlanAnswer` and `checkPlanSession` check. Dates and times are the learner's local calendar values
 * (`YYYY-MM-DD`, `HH:MM`); the server stores no time zone.
 */

export const SESSION_PRIORITIES = ["high", "normal", "low"] as const;
export type SessionPriority = (typeof SESSION_PRIORITIES)[number];

/** `focus` is a free focus the learner finished: always completed, and outside the plan's rules. */
export const SESSION_SOURCES = ["model", "template", "manual", "focus"] as const;
export type SessionSource = (typeof SESSION_SOURCES)[number];

export const RESOURCE_KINDS = ["resource", "certificate"] as const;

/** How the learner prefers to learn, as chosen in the plan builder. */
export const LEARNING_STYLES = ["mixed", "hands_on", "reading", "video"] as const;
export type LearningStyle = (typeof LEARNING_STYLES)[number];
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export const PLAN_LIMITS = {
  title: 120,
  outcome: 300,
  /** A session as the learner edits it. */
  minMinutes: 5,
  maxMinutes: 480,
  /** The weekly time a plan gets. */
  minBudget: 30,
  maxBudget: 600,
  budgetStep: 15,
  /** One planned session: at most `partTarget` by the split, never outside 15–120. */
  partTarget: 90,
  minPart: 15,
  maxPart: 120,
  /** The most sessions one plan can have: ceil(600 / 90). */
  planSessions: 7,
  sessions: 2000,
  sessionsPerWeek: 40,
  /** The notes and the cards one free focus links to its session. */
  focusRecords: 1000,
  resources: 500,
  resourceTitle: 120,
  provider: 80,
  url: 500,
  why: 300,
  suggestedResources: 4,
  suggestedCertificates: 2,
  /** A planned session's steps, deliverable and done-when check. */
  minSteps: 3,
  maxSteps: 5,
  minStepMinutes: 5,
  stepText: 140,
  deliverable: 160,
  doneWhen: 200,
  /** The longest outcome a planned session may have, in words. */
  outcomeWords: 25,
  /** What the learner tells the plan builder. */
  aim: 200,
  setup: 200,
  /** The week's goal a plan states, and what the learner says to revise a preview. */
  weekGoal: 200,
  weekGoalWords: 25,
  feedback: 500,
  /** A suggested certification's name and issuer. */
  certification: 120,
  /** A completed session's evidence note. */
  evidenceNote: 1000,
  /** Placement window and grid, in minutes after midnight. */
  dayStart: 9 * 60,
  dayEnd: 21 * 60,
  grid: 30,
} as const;

// ---------------------------------------------------------------------------------------
// Calendar dates and clock times

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function dateValue(date: string): number {
  const match = DATE.exec(date);
  return match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : NaN;
}

function dateText(value: number): string {
  return new Date(value).toISOString().slice(0, 10);
}

/** Whether a text is a real calendar date as `YYYY-MM-DD`. */
export function isCalendarDate(date: string): boolean {
  const value = dateValue(date);
  return Number.isFinite(value) && dateText(value) === date;
}

export function addDays(date: string, days: number): string {
  return dateText(dateValue(date) + days * DAY_MS);
}

/** The UTC calendar date of an instant as `YYYY-MM-DD`. */
export function dateOf(instant: Date): string {
  return dateText(instant.getTime());
}

/**
 * Whole weeks from the learner's today to a target date, rounded up: null without a date,
 * 0 when the date is today or has passed.
 */
export function weeksLeft(targetDate: string, today: string): number | null {
  if (!isCalendarDate(targetDate) || !isCalendarDate(today)) {
    return null;
  }
  const days = Math.round((dateValue(targetDate) - dateValue(today)) / DAY_MS);
  return days <= 0 ? 0 : Math.ceil(days / 7);
}

/** The learner's local date and time of an instant in their browser. */
export function localNow(instant = new Date()): { today: string; now: string } {
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    today: `${instant.getFullYear()}-${pad(instant.getMonth() + 1)}-${pad(instant.getDate())}`,
    now: `${pad(instant.getHours())}:${pad(instant.getMinutes())}`,
  };
}

/** The week of a date, Monday to Sunday. */
export function weekOf(today: string): string[] {
  const value = dateValue(today);
  const weekday = (new Date(value).getUTCDay() + 6) % 7;
  const monday = value - weekday * DAY_MS;
  return Array.from({ length: 7 }, (_, index) => dateText(monday + index * DAY_MS));
}

/** 0 for Monday to 6 for Sunday. */
export function weekdayIndex(date: string): number {
  return (new Date(dateValue(date)).getUTCDay() + 6) % 7;
}

/** Minutes after midnight of `HH:MM`. */
export function clockMinutes(clock: string): number {
  const match = CLOCK.exec(clock);
  return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
}

export function clockText(minutes: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/**
 * Whether a local date is plausible as "today" for a server at `serverNow`: within one day of
 * the server's UTC date, which covers every time zone.
 */
export function isPlausibleToday(today: string, serverNow: Date): boolean {
  const server = dateOf(serverNow);
  return [addDays(server, -1), server, addDays(server, 1)].includes(today);
}

export const calendarDate = z
  .string()
  .refine(isCalendarDate, "invalid_date")
  .describe("YYYY-MM-DD");
export const clockTime = z.string().regex(CLOCK, "invalid_time");

// ---------------------------------------------------------------------------------------
// Budget, session count, durations and priority

export function sessionCount(budget: number): number {
  return Math.max(1, Math.ceil(budget / PLAN_LIMITS.partTarget));
}

/**
 * Equal parts rounded down to 5 minutes; the rest goes to the last part, so the parts always
 * add up to the budget.
 */
export function splitBudget(budget: number, count = sessionCount(budget)): number[] {
  const base = Math.floor(budget / count / 5) * 5;
  return Array.from({ length: count }, (_, index) =>
    index === count - 1 ? budget - base * (count - 1) : base,
  );
}

/** High when a requirement behind the goal is mandatory, otherwise normal. */
export function planPriority(requirements: readonly { mandatory: boolean }[]): SessionPriority {
  return requirements.some((requirement) => requirement.mandatory) ? "high" : "normal";
}

// ---------------------------------------------------------------------------------------
// Placement in the week

export type Slot = { date: string; start: string; minutes: number };
type Busy = Slot & { id?: string; title?: string; source?: string };

/** Whether a session records a free focus rather than something planned. */
export const isFreeFocus = (session: { source?: string }): boolean => session.source === "focus";

/** The sessions that take a place in the plan. */
export function plannedSessions<T extends { source?: string }>(sessions: readonly T[]): T[] {
  return sessions.filter((session) => !isFreeFocus(session));
}

function interval(slot: Slot): [number, number] {
  const start = clockMinutes(slot.start);
  return [start, start + slot.minutes];
}

/**
 * The first session in `others` that shares time with `session`, ignoring itself by id. A free
 * focus records what happened, so it neither blocks a planned session nor is blocked by one.
 */
export function overlaps<T extends Busy>(session: Busy, others: readonly T[]): T | null {
  if (isFreeFocus(session)) {
    return null;
  }
  const [start, end] = interval(session);
  return (
    plannedSessions(others).find((other) => {
      if (other.date !== session.date || (session.id && other.id === session.id)) {
        return false;
      }
      const [otherStart, otherEnd] = interval(other);
      return start < otherEnd && otherStart < end;
    }) ?? null
  );
}

/** Whether a session ends by midnight of its own day. */
export function endsInDay(start: string, minutes: number): boolean {
  return clockMinutes(start) + minutes <= 24 * 60;
}

export type Placement = { full: false; slots: Slot[] } | { full: true };

/**
 * Places sessions of the given lengths from now until Sunday, between 09:00 and 21:00 on a
 * 30-minute grid, without overlapping `existing` or each other. Days without a session of
 * this plan come first, then the earliest free slot. When any one does not fit, the week is
 * full and nothing is placed.
 */
export function placeSessions(
  drafts: readonly { minutes: number }[],
  existing: readonly Slot[],
  { today, now }: { today: string; now: string },
): Placement {
  const days = weekOf(today).filter((date) => date >= today);
  const nowMinutes = clockMinutes(now);
  const earliest = (date: string) =>
    date === today
      ? Math.max(PLAN_LIMITS.dayStart, Math.ceil(nowMinutes / PLAN_LIMITS.grid) * PLAN_LIMITS.grid)
      : PLAN_LIMITS.dayStart;
  const placed: Slot[] = [];
  for (const { minutes } of drafts) {
    const used = new Set(placed.map((slot) => slot.date));
    const order = [
      ...days.filter((date) => !used.has(date)),
      ...days.filter((date) => used.has(date)),
    ];
    let slot: Slot | null = null;
    for (const date of order) {
      for (
        let start = earliest(date);
        start + minutes <= PLAN_LIMITS.dayEnd;
        start += PLAN_LIMITS.grid
      ) {
        const candidate = { date, start: clockText(start), minutes };
        if (!overlaps(candidate, [...existing, ...placed])) {
          slot = candidate;
          break;
        }
      }
      if (slot) {
        break;
      }
    }
    if (!slot) {
      return { full: true };
    }
    placed.push(slot);
  }
  return { full: false, slots: placed };
}

/** The week after the week of `today`, Monday to Sunday. */
export function nextWeekOf(today: string): string[] {
  return weekOf(addDays(today, 7));
}

/**
 * Where sessions go when they are postponed by a week, by id. Each keeps its weekday and time
 * when that is free; only then do the others get a free slot between 09:00 and 21:00, on the
 * same weekday first, so a displaced session never takes another one's own time. Null when any
 * one does not fit.
 */
export function postponeSlots(
  moving: readonly (Slot & { id: string })[],
  nextWeek: readonly Slot[],
): Map<string, Slot> | null {
  const slots = new Map<string, Slot>();
  const busy: Slot[] = [...nextWeek];
  const place = (id: string, slot: Slot) => {
    slots.set(id, slot);
    busy.push(slot);
  };
  const displaced: (Slot & { id: string })[] = [];
  for (const { id, date, start, minutes } of sortSessions(moving)) {
    const same = { date: addDays(date, 7), start, minutes };
    if (overlaps(same, busy)) {
      displaced.push({ id, ...same });
    } else {
      place(id, same);
    }
  }
  for (const { id, date, minutes } of displaced) {
    const monday = weekOf(date)[0]!;
    const otherDays = weekOf(date).filter((day) => day !== date);
    const blocked = otherDays.map((day) => ({ date: day, start: "00:00", minutes: 24 * 60 }));
    const whole = { today: monday, now: "00:00" };
    const sameDay = placeSessions([{ minutes }], [...busy, ...blocked], whole);
    const placement = sameDay.full ? placeSessions([{ minutes }], busy, whole) : sameDay;
    if (placement.full) {
      return null;
    }
    place(id, placement.slots[0]!);
  }
  return slots;
}

// ---------------------------------------------------------------------------------------
// Contracts

const title = z.string().trim().min(1, "required").max(PLAN_LIMITS.title, "too_long");
const outcome = z.string().trim().max(PLAN_LIMITS.outcome, "too_long").default("");
const minutes = z
  .number()
  .int()
  .min(PLAN_LIMITS.minMinutes, "too_short")
  .max(PLAN_LIMITS.maxMinutes, "too_long");

/** An https address with a host that has a dot and no credentials, or null. */
export function httpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > PLAN_LIMITS.url) {
    return null;
  }
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !url.hostname.includes(".") || url.username || url.password) {
      return null;
    }
    return url.href.length <= PLAN_LIMITS.url ? url.href : null;
  } catch {
    return null;
  }
}

/** A link the learner may add: an https address, or empty. */
export const optionalHttpsUrl = z
  .string()
  .trim()
  .max(PLAN_LIMITS.url, "too_long")
  .default("")
  .transform((value, context) => {
    if (value === "") {
      return "";
    }
    const url = httpsUrl(value);
    if (!url) {
      context.addIssue({ code: "custom", message: "invalid_url" });
      return z.NEVER;
    }
    return url;
  });

/** One step of a planned session. */
export const planStepSchema = z.object({
  text: z.string().trim().min(1, "required").max(PLAN_LIMITS.stepText, "too_long"),
  minutes: z.number().int().min(1).max(PLAN_LIMITS.maxMinutes),
});
export type PlanStep = z.infer<typeof planStepSchema>;

/** What makes a planned session actionable. Sessions added by hand have none of it. */
const sessionDetail = {
  steps: z
    .array(planStepSchema)
    .max(PLAN_LIMITS.maxSteps, "too_many")
    .refine((steps) => steps.length === 0 || steps.length >= PLAN_LIMITS.minSteps, "too_few")
    .default([]),
  deliverable: z.string().trim().max(PLAN_LIMITS.deliverable, "too_long").default(""),
  doneWhen: z.string().trim().max(PLAN_LIMITS.doneWhen, "too_long").default(""),
};

export const sessionSchema = z.object({
  id: identifier,
  skillId: identifier,
  title: z.string(),
  outcome: z.string(),
  date: calendarDate,
  start: clockTime,
  minutes: z.number().int(),
  priority: z.enum(SESSION_PRIORITIES),
  done: z.boolean(),
  doneAt: isoTimestamp.nullable(),
  source: z.enum(SESSION_SOURCES),
  ...sessionDetail,
  /** Kept resources this session uses. */
  resourceIds: z.array(identifier).default([]),
  /** What a completed session produced: a note and an https link, both possibly empty. */
  evidenceNote: z.string().default(""),
  evidenceLink: z.string().default(""),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type Session = z.infer<typeof sessionSchema>;

export const suggestionSchema = z.object({
  kind: z.enum(RESOURCE_KINDS),
  title: z.string().trim().min(1, "required").max(PLAN_LIMITS.resourceTitle, "too_long"),
  provider: z.string().trim().min(1, "required").max(PLAN_LIMITS.provider, "too_long"),
  url: z
    .string()
    .max(PLAN_LIMITS.url, "too_long")
    .transform((value, context) => {
      const url = httpsUrl(value);
      if (!url) {
        context.addIssue({ code: "custom", message: "invalid_url" });
        return z.NEVER;
      }
      return url;
    }),
  why: z.string().trim().min(1, "required").max(PLAN_LIMITS.why, "too_long"),
});
export type Suggestion = z.output<typeof suggestionSchema>;

export const resourceSchema = z.object({
  id: identifier,
  skillId: identifier,
  kind: z.enum(RESOURCE_KINDS),
  title: z.string(),
  provider: z.string(),
  url: z.string(),
  why: z.string(),
  source: z.literal("model"),
  createdAt: isoTimestamp,
});
export type Resource = z.infer<typeof resourceSchema>;

/** The learner's local "today", sent with every request that depends on the week. */
const localDay = { today: calendarDate };

const pastMidnight = { message: "past_midnight", path: ["minutes"] };

/** A session added by hand. */
export const sessionCreateSchema = z
  .object({
    ...localDay,
    skillId: identifier,
    title,
    outcome,
    date: calendarDate,
    start: clockTime,
    minutes,
    priority: z.enum(SESSION_PRIORITIES).default("normal"),
  })
  .refine((value) => endsInDay(value.start, value.minutes), pastMidnight);
export type SessionCreate = z.input<typeof sessionCreateSchema>;

/**
 * When a free focus that ends `now` began, as `HH:MM`. It stays within the day it is finished
 * on, so one that ran past midnight counts from 00:00.
 */
export function freeFocusStart(now: string, minutes: number): string {
  return clockText(Math.max(0, clockMinutes(now) - minutes));
}

/** A finished free focus, with the notes and cards made in it. */
export const freeFocusSchema = z
  .object({
    ...localDay,
    skillId: identifier,
    title,
    start: clockTime,
    minutes,
    materialIds: z.array(identifier).max(PLAN_LIMITS.focusRecords, "too_many").default([]),
    cardIds: z.array(identifier).max(PLAN_LIMITS.focusRecords, "too_many").default([]),
  })
  .refine((value) => endsInDay(value.start, value.minutes), pastMidnight);
export type FreeFocus = z.input<typeof freeFocusSchema>;

/**
 * The wording of a session as the learner edits it, in the plan preview or the session
 * dialog: the plan's limits, but none of the model's quality checks. Steps are none or 3–5;
 * their minutes are fitted to the session's duration when saved (`fitSteps`).
 */
export const sessionWordingSchema = z.object({ title, outcome, ...sessionDetail });
export type SessionWording = z.output<typeof sessionWordingSchema>;

/** What the session dialog changes. Without `wording`, the session keeps its wording. */
export const sessionUpdateSchema = z
  .object({
    ...localDay,
    date: calendarDate,
    start: clockTime,
    minutes,
    priority: z.enum(SESSION_PRIORITIES),
    done: z.boolean(),
    wording: sessionWordingSchema.optional(),
  })
  .refine((value) => endsInDay(value.start, value.minutes), pastMidnight);
export type SessionUpdate = z.input<typeof sessionUpdateSchema>;

/** Open sessions of the current week to move to next week. */
export const sessionPostponeSchema = z.object({
  ...localDay,
  ids: z.array(identifier).min(1).max(PLAN_LIMITS.sessionsPerWeek),
});
export type SessionPostpone = z.input<typeof sessionPostponeSchema>;

/**
 * The evidence of a completed session, in any week. Both empty clears it. The link is only
 * shown and opened, never fetched.
 */
export const sessionEvidenceSchema = z.object({
  note: z.string().trim().max(PLAN_LIMITS.evidenceNote, "too_long").default(""),
  link: optionalHttpsUrl,
});
export type SessionEvidence = z.input<typeof sessionEvidenceSchema>;

export const planPreviewInputSchema = z.object({
  ...localDay,
  now: clockTime,
  skillId: identifier,
  minutes: z
    .number()
    .int()
    .min(PLAN_LIMITS.minBudget, "too_short")
    .max(PLAN_LIMITS.maxBudget, "too_long")
    .refine((value) => value % PLAN_LIMITS.budgetStep === 0, "invalid_step"),
  /** Skip the model and build the template plan. */
  template: z.boolean().default(false),
  /** The language of the template wording and of the model's answer. */
  locale: z.enum(["en", "de"]).default("en"),
  /** What the learner wants by the end of the week; sent to the model only, never stored. */
  aim: z.string().trim().max(PLAN_LIMITS.aim, "too_long").default(""),
  style: z.enum(LEARNING_STYLES).default("mixed"),
  /** Tools and devices the learner has; sent to the model only, never stored. */
  setup: z.string().trim().max(PLAN_LIMITS.setup, "too_long").default(""),
  /**
   * Revise the preview on screen: its wording and what the learner says does not fit. Sent to
   * the model only, never stored. The budget and so the sessions' durations stay the same.
   */
  revision: z
    .object({
      feedback: z.string().trim().min(1, "required").max(PLAN_LIMITS.feedback, "too_long"),
      weekGoal: z.string().trim().max(PLAN_LIMITS.weekGoal, "too_long").default(""),
      sessions: z
        .array(z.object({ title, outcome, ...sessionDetail }))
        .min(1)
        .max(PLAN_LIMITS.planSessions),
    })
    .nullable()
    .default(null),
});
export type PlanPreviewInput = z.input<typeof planPreviewInputSchema>;

export const planDraftSchema = z
  .object({
    title,
    outcome,
    date: calendarDate,
    start: clockTime,
    minutes: z.number().int().min(PLAN_LIMITS.minPart).max(PLAN_LIMITS.maxPart),
    priority: z.enum(SESSION_PRIORITIES),
    ...sessionDetail,
    /** Suggestions of the same preview this session uses, by link. */
    resourceUrls: z
      .array(z.string().max(PLAN_LIMITS.url))
      .max(PLAN_LIMITS.suggestedResources + PLAN_LIMITS.suggestedCertificates)
      .default([]),
  })
  .refine((value) => endsInDay(value.start, value.minutes), pastMidnight);
export type PlanDraft = z.output<typeof planDraftSchema>;

/** Why a preview uses the template wording. */
export const TEMPLATE_REASONS = ["unavailable", "unusable", "chosen"] as const;
export type TemplateReason = (typeof TEMPLATE_REASONS)[number];

export const planPreviewSchema = z.object({
  skillId: identifier,
  minutes: z.number().int(),
  sessions: z.array(planDraftSchema),
  resources: z.array(suggestionSchema),
  source: z.enum(["model", "template"]),
  /** Set when the template was used, saying why. */
  reason: z.enum(TEMPLATE_REASONS).nullable(),
  /** The sessions did not fit this week; nothing is proposed. */
  full: z.boolean(),
  /** What this week works toward, in one sentence. */
  weekGoal: z.string().default(""),
  /** A certification the model suggests for a certification goal without a name; unverified. */
  suggestedCertification: z.string().default(""),
});
export type PlanPreview = z.infer<typeof planPreviewSchema>;

export const planJobSchema = z.object({
  id: z.string(),
  state: z.enum(["queued", "reading", "done", "failed"]),
  position: z.number().int().min(0),
  startedAt: z.string().datetime(),
  preview: planPreviewSchema.nullable(),
  /** 1 while the model words the plan, 2 while it revises sessions that failed the checks. */
  part: z.number().int().min(1).default(1),
  error: z.enum(["model_unavailable", "unreadable", "timeout", "cancelled"]).nullable(),
});
export type PlanJob = z.infer<typeof planJobSchema>;

/** A started preview: a model job to follow, or the finished template preview. */
export const planStartedSchema = z.object({
  job: planJobSchema.nullable(),
  preview: planPreviewSchema.nullable(),
});
export type PlanStarted = z.infer<typeof planStartedSchema>;

/** What the learner keeps from a preview: the sessions and the accepted suggestions. */
export const planApplySchema = z.object({
  ...localDay,
  skillId: identifier,
  source: z.enum(["model", "template"]),
  sessions: z.array(planDraftSchema).min(1).max(PLAN_LIMITS.planSessions),
  resources: z
    .array(suggestionSchema)
    .max(PLAN_LIMITS.suggestedResources + PLAN_LIMITS.suggestedCertificates)
    .default([]),
});
export type PlanApply = z.input<typeof planApplySchema>;

export const planAppliedSchema = z.object({
  sessions: z.number().int(),
  resources: z.number().int(),
});
export type PlanApplied = z.infer<typeof planAppliedSchema>;

// ---------------------------------------------------------------------------------------
// Template wording and the model's answer

export type PlanTemplateCopy = {
  /** Titles for the sessions before the last, used in turn. */
  titles: readonly ((skill: string) => string)[];
  outcomes: readonly ((skill: string) => string)[];
  /** The last session when the goal states no outcome. */
  finalTitle: (skill: string) => string;
  finalOutcome: (skill: string) => string;
  /** Four steps: look back, the core task, notes, check. Shares 10/60/20/10 per cent. */
  steps: { review: string; core: (title: string) => string; notes: string; check: string };
  deliverable: (skill: string) => string;
  finalDeliverable: (skill: string) => string;
  doneWhen: (skill: string) => string;
  /** The week's goal without the learner's aim: from the goal's outcome, else its name. */
  weekGoal: (skill: string, outcome: string) => string;
};

/** What a plan says for one session, before it is placed in the week. */
export type PlanWording = {
  title: string;
  outcome: string;
  steps: PlanStep[];
  deliverable: string;
  doneWhen: string;
  /** Links of the plan's suggestions this session uses. */
  resourceUrls: string[];
};

/**
 * Step minutes that add up to `total`: rescaled to the model's proportions, each a multiple
 * of 5 and at least 5, the remainder on the last step. Steps that cannot get 5 minutes each
 * are dropped from the end.
 */
export function fitSteps(steps: readonly PlanStep[], total: number): PlanStep[] {
  const usable = steps.slice(0, Math.floor(total / PLAN_LIMITS.minStepMinutes));
  if (usable.length === 0) {
    return [];
  }
  const weights = usable.map((step) =>
    Number.isFinite(step.minutes) && step.minutes > 0 ? step.minutes : 1,
  );
  const sum = weights.reduce((a, b) => a + b, 0);
  const result = usable.map((step, index) => ({
    text: step.text,
    minutes: Math.max(5, Math.round(((weights[index]! / sum) * total) / 5) * 5),
  }));
  const others = () => result.slice(0, -1).reduce((a, step) => a + step.minutes, 0);
  let last = total - others();
  while (last < PLAN_LIMITS.minStepMinutes) {
    let largest = -1;
    for (let index = 0; index < result.length - 1; index += 1) {
      if (
        result[index]!.minutes > 5 &&
        (largest < 0 || result[index]!.minutes > result[largest]!.minutes)
      ) {
        largest = index;
      }
    }
    if (largest < 0) {
      break;
    }
    result[largest]!.minutes -= 5;
    last += 5;
  }
  result[result.length - 1]!.minutes = last;
  return result;
}

/** The template sessions for a goal: practice first, the goal's outcome last. */
export function templateWording(
  copy: PlanTemplateCopy,
  goal: { name: string; outcome: string },
  durations: readonly number[],
): PlanWording[] {
  const count = durations.length;
  return durations.map((minutes, index) => {
    const last = index === count - 1;
    const turn = index % copy.titles.length;
    const title = last
      ? clip(goal.outcome, PLAN_LIMITS.title) || copy.finalTitle(goal.name)
      : clip(copy.titles[turn]!(goal.name), PLAN_LIMITS.title);
    const { review, core, notes, check } = copy.steps;
    return {
      title,
      outcome: last
        ? copy.finalOutcome(goal.name)
        : clip(copy.outcomes[turn % copy.outcomes.length]!(goal.name), PLAN_LIMITS.outcome),
      steps: fitSteps(
        [
          { text: review, minutes: 10 },
          { text: clip(core(title), PLAN_LIMITS.stepText), minutes: 60 },
          { text: notes, minutes: 20 },
          { text: check, minutes: 10 },
        ],
        minutes,
      ),
      deliverable: clip(
        last ? goal.outcome || copy.finalDeliverable(goal.name) : copy.deliverable(goal.name),
        PLAN_LIMITS.deliverable,
      ),
      doneWhen: clip(copy.doneWhen(goal.name), PLAN_LIMITS.doneWhen),
      resourceUrls: [],
    };
  });
}

function clip(value: unknown, limit: number): string {
  if (typeof value !== "string") {
    return "";
  }
  const text = value.replace(/\s+/g, " ").trim();
  return text.length <= limit ? text : `${text.slice(0, limit - 1).trimEnd()}…`;
}

/** One line of model text: single spaces, no control characters, never shortened. */
function line(value: unknown): string {
  return typeof value === "string"
    ? value
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** Suggestions with a usable https link, provider and reason, each link once. */
export function cleanSuggestions(raw: unknown): Suggestion[] {
  const answer = record(raw);
  const seen = new Set<string>();
  const result: Suggestion[] = [];
  const take = (items: unknown, kind: (typeof RESOURCE_KINDS)[number], limit: number) => {
    let kept = 0;
    for (const item of list(items)) {
      if (kept >= limit) {
        break;
      }
      const entry = record(item);
      const url = httpsUrl(entry.url);
      const suggestion = {
        kind,
        title: clip(entry.title, PLAN_LIMITS.resourceTitle),
        provider: clip(entry.provider, PLAN_LIMITS.provider),
        url: url ?? "",
        why: clip(entry.why, PLAN_LIMITS.why),
      };
      const key = url?.toLowerCase();
      if (!url || !key || seen.has(key) || !suggestion.title || !suggestion.provider) {
        continue;
      }
      if (!suggestion.why) {
        continue;
      }
      seen.add(key);
      result.push(suggestion);
      kept += 1;
    }
  };
  take(answer.resources, "resource", PLAN_LIMITS.suggestedResources);
  take(answer.certificates, "certificate", PLAN_LIMITS.suggestedCertificates);
  return result;
}

// ---------------------------------------------------------------------------------------
// Quality checks on the model's sessions

export const PLAN_PROBLEMS = [
  "missing_title",
  "vague_title",
  "long_outcome",
  "steps",
  "deliverable",
  "too_long",
] as const;
export type PlanProblem = (typeof PLAN_PROBLEMS)[number];

/**
 * Openings that name a topic instead of something to do. Matched at the start of a title,
 * case-insensitive, English and German.
 */
const VAGUE_TITLE =
  /^(explore|exploring|understand|understanding|learn about|learning about|learn the basics|get familiar|getting familiar|get to know|familiari[sz]e|overview|an overview|introduction|intro to|dive into|look into|research|erkunde|erkunden|verstehe|verstehen|lerne über|lernen über|kennenlernen|lerne .{1,40} kennen|mach dich vertraut|sich vertraut machen|vertraut machen|überblick|einen überblick|einführung|einstieg in|tauche ein|beschäftige dich)\b/iu;

/** What is wrong with one proposed session; an empty list means it passes. */
export function checkPlanSession(
  session: Pick<PlanWording, "title" | "outcome" | "steps" | "deliverable" | "doneWhen">,
): PlanProblem[] {
  const problems: PlanProblem[] = [];
  if (!session.title) {
    problems.push("missing_title");
  } else if (VAGUE_TITLE.test(session.title)) {
    problems.push("vague_title");
  }
  if (session.outcome.split(/\s+/).filter(Boolean).length > PLAN_LIMITS.outcomeWords) {
    problems.push("long_outcome");
  }
  if (session.steps.length < PLAN_LIMITS.minSteps || session.steps.length > PLAN_LIMITS.maxSteps) {
    problems.push("steps");
  }
  if (!session.deliverable) {
    problems.push("deliverable");
  }
  if (
    session.title.length > PLAN_LIMITS.title ||
    session.outcome.length > PLAN_LIMITS.outcome ||
    session.deliverable.length > PLAN_LIMITS.deliverable ||
    session.doneWhen.length > PLAN_LIMITS.doneWhen ||
    session.steps.some((step) => step.text.length > PLAN_LIMITS.stepText)
  ) {
    problems.push("too_long");
  }
  return problems;
}

/** One session slot of a model answer: its wording and what is wrong with it. */
export type PlanSlot = { wording: PlanWording; problems: PlanProblem[] };

export type PlanAnswer = {
  slots: PlanSlot[];
  resources: Suggestion[];
  /** The model's week goal and certification suggestion, cleaned; empty when not given. */
  weekGoal: string;
  certification: string;
};

/**
 * The model's answer read against the template's durations: text cleaned but never
 * shortened, step minutes fitted, each session's resources mapped from titles to the links of
 * this answer's own suggestions, and each slot checked.
 */
export function readPlanAnswer(raw: unknown, template: readonly PlanWording[]): PlanAnswer {
  const resources = cleanSuggestions(raw);
  const byTitle = new Map(resources.map((entry) => [entry.title.toLowerCase(), entry.url]));
  const answered = list(record(raw).sessions);
  const slots = template.map((fallback, index) => {
    const entry = record(answered[index]);
    const total = fallback.steps.reduce((sum, step) => sum + step.minutes, 0);
    const steps = list(entry.steps)
      .map((item) => {
        const step = record(item);
        return { text: line(step.text), minutes: Number(step.minutes) };
      })
      .filter((step) => step.text);
    const wording: PlanWording = {
      title: line(entry.title),
      outcome: line(entry.outcome),
      steps: steps.length <= PLAN_LIMITS.maxSteps ? fitSteps(steps, total) : steps,
      deliverable: line(entry.deliverable),
      doneWhen: line(entry.doneWhen),
      resourceUrls: [
        ...new Set(
          list(entry.resources)
            .map((title) => byTitle.get(line(title).toLowerCase()))
            .filter((url): url is string => Boolean(url)),
        ),
      ],
    };
    return { wording, problems: checkPlanSession(wording) };
  });
  const answer = record(raw);
  return {
    slots,
    resources,
    weekGoal: line(answer.weekGoal),
    certification: line(answer.certification),
  };
}

/** Problems of an answer's failing sessions, numbered from 1, for the revision request. */
/** The template's week goal for a goal. */
export function templateWeekGoal(
  copy: PlanTemplateCopy,
  goal: { name: string; outcome: string },
): string {
  return clip(copy.weekGoal(goal.name, goal.outcome), PLAN_LIMITS.weekGoal);
}

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/**
 * The week goal a plan states: the learner's own aim when given, else the model's goal when
 * it is one usable sentence, else the template's.
 */
export function pickWeekGoal(aim: string, modelGoal: string, fallback: string): string {
  const own = line(aim);
  if (own) {
    return own.slice(0, PLAN_LIMITS.aim);
  }
  const proposed = line(modelGoal);
  return proposed &&
    proposed.length <= PLAN_LIMITS.weekGoal &&
    words(proposed) <= PLAN_LIMITS.weekGoalWords
    ? proposed
    : fallback;
}

/**
 * The certification suggestion a preview may show: only for a certification goal without a
 * name, one line, dropped rather than shortened when too long.
 */
export function pickCertification(
  strategy: { kind: string; certifications: readonly unknown[] } | null,
  suggestion: string,
): string {
  const needsSuggestion =
    strategy?.kind === "certification" && strategy.certifications.length === 0;
  if (!needsSuggestion) {
    return "";
  }
  const name = line(suggestion);
  return name.length <= PLAN_LIMITS.certification ? name : "";
}

export function planProblems(answer: PlanAnswer): { session: number; problems: PlanProblem[] }[] {
  return answer.slots.flatMap((slot, index) =>
    slot.problems.length > 0 ? [{ session: index + 1, problems: slot.problems }] : [],
  );
}

export type NormalisedPlan = {
  sessions: PlanWording[];
  resources: Suggestion[];
  source: "model" | "template";
  /** The model's week goal and certification suggestion; empty for a template plan. */
  weekGoal: string;
  certification: string;
};

/**
 * The plan from a first answer and, when it was asked for, a revised one. Each slot takes
 * the first passing version (revised, then original), else the template's wording. Resources
 * are both answers' suggestions, each link once; sessions refer only to links kept. Without
 * any passing slot the result is the template plan, without suggestions.
 */
export function mergePlanAnswers(
  first: PlanAnswer,
  revised: PlanAnswer | null,
  template: readonly PlanWording[],
): NormalisedPlan {
  const chosen = template.map((_, index) => {
    for (const answer of [revised, first]) {
      const slot = answer?.slots[index];
      if (slot && slot.problems.length === 0) {
        return slot.wording;
      }
    }
    return null;
  });
  if (chosen.every((wording) => wording === null)) {
    return {
      sessions: [...template],
      resources: [],
      source: "template",
      weekGoal: "",
      certification: "",
    };
  }
  const resources: Suggestion[] = [];
  const counts = { resource: 0, certificate: 0 };
  const limits = {
    resource: PLAN_LIMITS.suggestedResources,
    certificate: PLAN_LIMITS.suggestedCertificates,
  };
  for (const suggestion of [...(revised?.resources ?? []), ...first.resources]) {
    const known = resources.some(
      (entry) => entry.url.toLowerCase() === suggestion.url.toLowerCase(),
    );
    if (!known && counts[suggestion.kind] < limits[suggestion.kind]) {
      counts[suggestion.kind] += 1;
      resources.push(suggestion);
    }
  }
  const kept = new Set(resources.map((entry) => entry.url));
  return {
    sessions: chosen.map((wording, index) =>
      wording
        ? { ...wording, resourceUrls: wording.resourceUrls.filter((url) => kept.has(url)) }
        : template[index]!,
    ),
    resources,
    source: "model",
    weekGoal: (revised?.weekGoal || first.weekGoal) ?? "",
    certification: (revised?.certification || first.certification) ?? "",
  };
}

/** A single answer as a plan, without a revision. */
export function normalisePlanAnswer(
  raw: unknown,
  template: readonly PlanWording[],
): NormalisedPlan {
  return mergePlanAnswers(readPlanAnswer(raw, template), null, template);
}

// ---------------------------------------------------------------------------------------
// What the plan views show

export type SessionState = "complete" | "today" | "scheduled" | "past";

/** Complete when done; Today for an open session today; Scheduled before; Past after. */
export function sessionState(session: Pick<Session, "date" | "done">, today: string): SessionState {
  if (session.done) {
    return "complete";
  }
  if (session.date === today) {
    return "today";
  }
  return session.date > today ? "scheduled" : "past";
}

/** Sessions in time order. */
export function sortSessions<T extends Pick<Session, "date" | "start">>(
  sessions: readonly T[],
): T[] {
  return [...sessions].sort(
    (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
  );
}

/** Open sessions by priority (High, Normal, Low), then time. */
export function prioritySessions<T extends Pick<Session, "date" | "start" | "priority" | "done">>(
  sessions: readonly T[],
): T[] {
  return sortSessions(sessions.filter((session) => !session.done)).sort(
    (a, b) => SESSION_PRIORITIES.indexOf(a.priority) - SESSION_PRIORITIES.indexOf(b.priority),
  );
}

/** The next open session from now on: later today, or on a later day. */
export function nextSession<T extends Pick<Session, "date" | "start" | "minutes" | "done">>(
  sessions: readonly T[],
  today: string,
  now: string,
): T | null {
  const current = clockMinutes(now);
  return (
    sortSessions(sessions).find(
      (session) =>
        !session.done &&
        (session.date > today ||
          (session.date === today && clockMinutes(session.start) + session.minutes > current)),
    ) ?? null
  );
}

/** Planned time, without recorded free focus. */
export function scheduledMinutes(
  sessions: readonly (Pick<Session, "minutes"> & { source?: string })[],
): number {
  return plannedSessions(sessions).reduce((total, session) => total + session.minutes, 0);
}

/** Sessions in the week of `today`. */
export function inWeek<T extends Pick<Session, "date">>(
  sessions: readonly T[],
  today: string,
): T[] {
  const week = weekOf(today);
  return sessions.filter((session) => session.date >= week[0]! && session.date <= week[6]!);
}
