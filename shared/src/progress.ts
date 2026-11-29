import { z } from "zod";
import {
  addDays,
  calendarDate,
  isCalendarDate,
  sessionSchema,
  sortSessions,
  weekOf,
  type Session,
} from "./plans.js";

/**
 * Progress: what the learner completed in one week (Monday to Sunday) or calendar month. Every
 * figure comes from the sessions dated in the period; completed minutes are a session's own
 * minutes. Dates are the learner's local calendar values, as for sessions.
 */

export const PROGRESS_UNITS = ["week", "month"] as const;
export type ProgressUnit = (typeof PROGRESS_UNITS)[number];

export type ProgressPeriod = { unit: ProgressUnit; from: string; to: string };

function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}

/** The 1st of the month `step` months after the month of `date`. */
function addMonths(date: string, step: number): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7)) - 1 + step;
  const shifted = new Date(Date.UTC(year, month, 1));
  return shifted.toISOString().slice(0, 10);
}

function period(unit: ProgressUnit, from: string): ProgressPeriod {
  const to = unit === "week" ? addDays(from, 6) : addDays(addMonths(from, 1), -1);
  return { unit, from, to };
}

/** The period that contains `date`. */
export function periodOf(unit: ProgressUnit, date: string): ProgressPeriod {
  return period(unit, unit === "week" ? weekOf(date)[0]! : monthStart(date));
}

/** Whether `date` starts a period: a Monday for a week, the 1st for a month. */
export function isPeriodStart(unit: ProgressUnit, date: string): boolean {
  return isCalendarDate(date) && periodOf(unit, date).from === date;
}

/** The period `step` periods before (negative) or after the one starting on `from`. */
export function shiftPeriod(unit: ProgressUnit, from: string, step: number): ProgressPeriod {
  return period(unit, unit === "week" ? addDays(from, 7 * step) : addMonths(from, step));
}

/** Whether a period may be shown: it starts a period and does not lie after today's. */
export function isShownPeriod(unit: ProgressUnit, from: string, today: string): boolean {
  return isPeriodStart(unit, from) && from <= periodOf(unit, today).from;
}

/** The days of a period, in order. */
export function periodDays(value: ProgressPeriod): string[] {
  const days: string[] = [];
  for (let day = value.from; day <= value.to; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

type Counted = Pick<Session, "minutes" | "done" | "skillId">;

export type ProgressSummary = {
  completedMinutes: number;
  plannedMinutes: number;
  completed: number;
  total: number;
  skillsPractised: number;
};

/** The period's figures: completed of all minutes, completed of all sessions, goals practised. */
export function progressSummary(sessions: readonly Counted[]): ProgressSummary {
  const done = sessions.filter((session) => session.done);
  return {
    completedMinutes: done.reduce((total, session) => total + session.minutes, 0),
    plannedMinutes: sessions.reduce((total, session) => total + session.minutes, 0),
    completed: done.length,
    total: sessions.length,
    skillsPractised: new Set(done.map((session) => session.skillId)).size,
  };
}

export type ProgressBucket = { from: string; to: string; completed: number; planned: number };

/**
 * Completed and planned minutes per day of a week, or per Monday-to-Sunday week of a month,
 * cut to the month's days.
 */
export function progressBuckets(
  value: ProgressPeriod,
  sessions: readonly Pick<Session, "date" | "minutes" | "done">[],
): ProgressBucket[] {
  const buckets: ProgressBucket[] = [];
  let from = value.from;
  while (from <= value.to) {
    const end = value.unit === "week" ? from : weekOf(from)[6]!;
    const to = end < value.to ? end : value.to;
    const here = sessions.filter((session) => session.date >= from && session.date <= to);
    buckets.push({
      from,
      to,
      completed: here
        .filter((session) => session.done)
        .reduce((total, session) => total + session.minutes, 0),
      planned: here.reduce((total, session) => total + session.minutes, 0),
    });
    from = addDays(to, 1);
  }
  return buckets;
}

export type SkillTime = { skillId: string; minutes: number; share: number };

/**
 * Every goal with a session in the period, with its completed minutes and its share of the
 * period's completed minutes (0 to 1), the most first; equal goals keep their first session's
 * order.
 */
export function timeBySkill(sessions: readonly Counted[]): SkillTime[] {
  const minutes = new Map<string, number>();
  for (const session of sessions) {
    minutes.set(
      session.skillId,
      (minutes.get(session.skillId) ?? 0) + (session.done ? session.minutes : 0),
    );
  }
  const total = [...minutes.values()].reduce((sum, value) => sum + value, 0);
  return [...minutes.entries()]
    .map(([skillId, value]) => ({ skillId, minutes: value, share: total ? value / total : 0 }))
    .sort((a, b) => b.minutes - a.minutes);
}

/** The history: completed sessions first, then all by date and time. */
export function historyOrder<T extends Pick<Session, "date" | "start" | "done">>(
  sessions: readonly T[],
): T[] {
  return sortSessions(sessions).sort((a, b) => Number(b.done) - Number(a.done));
}

// ---------------------------------------------------------------------------------------
// Contracts

export const progressQuerySchema = z.object({
  unit: z.enum(PROGRESS_UNITS),
  from: calendarDate,
  today: calendarDate,
});
export type ProgressQuery = z.infer<typeof progressQuerySchema>;

export const progressSchema = z.object({
  period: z.object({ unit: z.enum(PROGRESS_UNITS), from: calendarDate, to: calendarDate }),
  sessions: z.array(sessionSchema),
});
export type Progress = z.infer<typeof progressSchema>;
