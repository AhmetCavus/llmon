import {
  isPlausibleToday,
  isShownPeriod,
  periodOf,
  progressQuerySchema,
  type Progress,
  type ProgressUnit,
} from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError } from "../platform/errors.js";
import * as sessions from "../sessions/sessions.repository.js";

/**
 * Progress reads the sessions of one week or month. It only reads: changing a session stays
 * with the sessions feature and its current-week rule, apart from evidence.
 */

const invalidInput = () => new LlmonError(400, "invalid_input");

/**
 * The sessions of the period starting on `from`, which must start a week (Monday) or month
 * (the 1st) and must not lie after the period of the learner's plausible `today`.
 */
/** The sessions of a shown period, or null for a period Progress cannot show. */
export async function periodSessions(
  ownerId: string,
  unit: ProgressUnit,
  from: string,
  today: string,
  now = new Date(),
): Promise<Progress | null> {
  if (!isPlausibleToday(today, now) || !isShownPeriod(unit, from, today)) {
    return null;
  }
  const period = periodOf(unit, from);
  return { period, sessions: await sessions.listBetween(ownerId, period.from, period.to) };
}

export async function show(account: Account, query: unknown, now = new Date()): Promise<Progress> {
  const { unit, from, today } = progressQuerySchema.parse(query);
  const progress = await periodSessions(account.id, unit, from, today, now);
  if (!progress) {
    throw invalidInput();
  }
  return progress;
}
