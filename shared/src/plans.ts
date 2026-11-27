import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";

/**
 * The Education Plan: sessions for a learning goal placed in the learner's current week, and
 * the resources and certificates the learner kept from a plan's suggestions.
 *
 * Code owns the plan: the number of sessions, their durations, priority and placement follow
 * the rules below. A model only supplies wording (titles, outcomes) and suggestions, which
 * `normalisePlanAnswer` checks. Dates and times are the learner's local calendar values
 * (`YYYY-MM-DD`, `HH:MM`); the server stores no time zone.
 */

export const SESSION_PRIORITIES = ["high", "normal", "low"] as const;
export type SessionPriority = (typeof SESSION_PRIORITIES)[number];

export const SESSION_SOURCES = ["model", "template", "manual"] as const;
export type SessionSource = (typeof SESSION_SOURCES)[number];

export const RESOURCE_KINDS = ["resource", "certificate"] as const;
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
  resources: 500,
  resourceTitle: 120,
  provider: 80,
  url: 500,
  why: 300,
  suggestedResources: 4,
  suggestedCertificates: 2,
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
type Busy = Slot & { id?: string; title?: string };

function interval(slot: Slot): [number, number] {
  const start = clockMinutes(slot.start);
  return [start, start + slot.minutes];
}

/** The first session in `others` that shares time with `session`, ignoring itself by id. */
export function overlaps<T extends Busy>(session: Busy, others: readonly T[]): T | null {
  const [start, end] = interval(session);
  return (
    others.find((other) => {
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

/** What the session dialog changes. */
export const sessionUpdateSchema = z
  .object({
    ...localDay,
    date: calendarDate,
    start: clockTime,
    minutes,
    priority: z.enum(SESSION_PRIORITIES),
    done: z.boolean(),
  })
  .refine((value) => endsInDay(value.start, value.minutes), pastMidnight);
export type SessionUpdate = z.input<typeof sessionUpdateSchema>;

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
});
export type PlanPreview = z.infer<typeof planPreviewSchema>;

export const planJobSchema = z.object({
  id: z.string(),
  state: z.enum(["queued", "reading", "done", "failed"]),
  position: z.number().int().min(0),
  startedAt: z.string().datetime(),
  preview: planPreviewSchema.nullable(),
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
};

export type PlanWording = { title: string; outcome: string };

/** The template sessions for a goal: practice first, the goal's outcome last. */
export function templateWording(
  copy: PlanTemplateCopy,
  goal: { name: string; outcome: string },
  count: number,
): PlanWording[] {
  return Array.from({ length: count }, (_, index) => {
    if (index === count - 1) {
      return {
        title: clip(goal.outcome, PLAN_LIMITS.title) || copy.finalTitle(goal.name),
        outcome: copy.finalOutcome(goal.name),
      };
    }
    const turn = index % copy.titles.length;
    return {
      title: clip(copy.titles[turn]!(goal.name), PLAN_LIMITS.title),
      outcome: clip(copy.outcomes[turn % copy.outcomes.length]!(goal.name), PLAN_LIMITS.outcome),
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

export type NormalisedPlan = {
  sessions: PlanWording[];
  resources: Suggestion[];
  source: "model" | "template";
};

/**
 * The model's answer as wording for exactly `template.length` sessions. Text is trimmed and
 * limited; a slot without a usable title gets the template's wording. An answer without any
 * usable title becomes the template plan, without suggestions.
 */
export function normalisePlanAnswer(
  raw: unknown,
  template: readonly PlanWording[],
): NormalisedPlan {
  const answered = list(record(raw).sessions);
  const sessions = template.map((fallback, index) => {
    const entry = record(answered[index]);
    const title = clip(entry.title, PLAN_LIMITS.title);
    return title
      ? { title, outcome: clip(entry.outcome, PLAN_LIMITS.outcome) || fallback.outcome }
      : null;
  });
  if (sessions.every((session) => session === null)) {
    return { sessions: [...template], resources: [], source: "template" };
  }
  return {
    sessions: sessions.map((session, index) => session ?? template[index]!),
    resources: cleanSuggestions(raw),
    source: "model",
  };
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

export function scheduledMinutes(sessions: readonly Pick<Session, "minutes">[]): number {
  return sessions.reduce((total, session) => total + session.minutes, 0);
}

/** Sessions in the week of `today`. */
export function inWeek<T extends Pick<Session, "date">>(
  sessions: readonly T[],
  today: string,
): T[] {
  const week = weekOf(today);
  return sessions.filter((session) => session.date >= week[0]! && session.date <= week[6]!);
}
