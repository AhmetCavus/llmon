import { sessionState, type Copy, type Session, type SessionState } from "@llmon/shared";

/**
 * How the Education Plan writes durations, days and the week. Dates are the learner's local
 * calendar dates; they are formatted as UTC days so no time zone shifts them.
 */

const utcDay = (date: string) => new Date(`${date}T12:00:00Z`);

export function durationText(copy: Copy, minutes: number): string {
  return minutes < 60
    ? copy.plan.minutes(minutes)
    : copy.plan.hours(Math.floor(minutes / 60), minutes % 60);
}

/** "Mon", "Di" … */
export function dayShort(locale: string, date: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" })
    .format(utcDay(date))
    .replace(/\.$/, "");
}

export function dayNumber(date: string): number {
  return Number(date.slice(8, 10));
}

/** "Mon 23 Nov" for a day picker. */
export function dayLabel(locale: string, date: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(utcDay(date));
}

/** "31 Mar 2027" for a target date. */
export function dateText(locale: string, date: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcDay(date));
}

/** The strategic goal's tag: "Certification · by 31 Mar 2027". */
export function strategyTag(
  copy: Copy,
  locale: string,
  strategy: { kind: keyof Copy["skillProfile"]["strategyKinds"]; targetDate: string },
): string {
  const text = copy.skillProfile;
  return text.strategyTag(
    text.strategyKinds[strategy.kind],
    strategy.targetDate ? dateText(locale, strategy.targetDate) : "",
  );
}

/** "23–29 Nov 2026". */
export function weekRange(locale: string, week: readonly string[]): string {
  const format = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return format.formatRange(utcDay(week[0]!), utcDay(week[6]!));
}

/** "Today · 18:00" or "Sat · 10:00". */
export function whenText(copy: Copy, locale: string, session: Session, today: string): string {
  const day = session.date === today ? copy.plan.states.today : dayShort(locale, session.date);
  return `${day} · ${session.start}`;
}

export const STATE_TONE: Record<SessionState, string> = {
  complete: "known",
  today: "active",
  scheduled: "",
  past: "review",
};

export function stateOf(session: Session, today: string): SessionState {
  return sessionState(session, today);
}
