import { z } from "zod";
import { addDays, calendarDate } from "./plans.js";

/**
 * Repetition, the same for learning cards (`cards.ts`) and questions (`questions.ts`): when
 * something is due again after an answer, and the round it is asked in. The round lives in the
 * browser; every answer is stored when it is given.
 */

/** Days until something is due again after it was known; `box` counts how often in a row. */
export const REVIEW_INTERVALS = [1, 3, 7, 16, 35] as const;

/** The dates of a card or question, part of its record. */
export const scheduleFields = {
  /** How often in a row it was known when due. */
  box: z.number().int().min(0).max(REVIEW_INTERVALS.length),
  /** The learner's local date from which it is due. */
  due: calendarDate,
};
export type Schedule = { box: number; due: string };

/** An answer given while learning cards or in the quiz. */
export const reviewSchema = z.object({ today: calendarDate, knew: z.boolean() });
export type Review = z.input<typeof reviewSchema>;

export const isDue = (item: Pick<Schedule, "due">, today: string): boolean => item.due <= today;

/**
 * When something is due after an answer. Only what is due moves up, so practising early changes
 * nothing, and what was missed and then known in the same round stays due tomorrow.
 */
export function reviewed({ box, due }: Schedule, knew: boolean, today: string): Schedule {
  if (!knew) {
    return { box: 0, due: addDays(today, 1) };
  }
  if (!isDue({ due }, today)) {
    return { box, due };
  }
  const next = Math.min(box + 1, REVIEW_INTERVALS.length);
  return { box: next, due: addDays(today, REVIEW_INTERVALS[next - 1]!) };
}

export type Round<T> = {
  /** What is still to be known; the first one is on screen. */
  queue: T[];
  total: number;
  /** What was missed at least once, in the order it was first missed. */
  missed: T[];
};

/** The items in random order. `random` is `Math.random` or a stub. */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const order = [...items];
  for (let last = order.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));
    [order[last], order[other]] = [order[other]!, order[last]!];
  }
  return order;
}

export const startRound = <T>(
  items: readonly T[],
  random: () => number = Math.random,
): Round<T> => ({ queue: shuffled(items, random), total: items.length, missed: [] });

/** Answers the first one: known, it leaves the round; missed, it goes to its end. */
export function answerRound<T>(round: Round<T>, knew: boolean): Round<T> {
  const [item, ...others] = round.queue;
  if (item === undefined) {
    return round;
  }
  if (knew) {
    return { ...round, queue: others };
  }
  const missed = round.missed.includes(item) ? round.missed : [...round.missed, item];
  return { ...round, queue: [...others, item], missed };
}
