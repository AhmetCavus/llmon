import {
  calendarDate,
  fitSteps,
  freeFocusSchema,
  isFreeFocus,
  isPlausibleToday,
  nextWeekOf,
  overlaps,
  PLAN_LIMITS,
  plannedSessions,
  postponeSlots,
  sessionCreateSchema,
  sessionEvidenceSchema,
  sessionPostponeSchema,
  sessionUpdateSchema,
  weekOf,
  type Session,
  type Slot,
} from "@llmon/shared";
import { z } from "zod";
import * as cards from "../cards/cards.repository.js";
import * as materials from "../materials/materials.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import * as skills from "../skills/skills.repository.js";
import * as repository from "./sessions.repository.js";

type SessionUpdateFields = z.output<typeof sessionUpdateSchema>;

/**
 * Sessions of the learner's current week, and of next week once postponed. The browser sends its
 * local `today`; it is accepted within one day of the server's date. A new session must lie in
 * its week, a moved one in that week or the next.
 */

const invalidInput = () => new LlmonError(400, "invalid_input");

/** The week of the learner's `today`, after checking that date is plausible now. */
export function currentWeek(today: string, now = new Date()): string[] {
  if (!isPlausibleToday(today, now)) {
    throw invalidInput();
  }
  return weekOf(today);
}

export function assertInWeek(week: readonly string[], date: string): void {
  if (!week.includes(date)) {
    throw new LlmonError(409, "outside_week");
  }
}

/** Refuses a session that shares time with another one, naming that session. */
export function assertFree(
  slot: Slot & { id?: string; source?: string },
  others: readonly (Slot & { id?: string; title: string })[],
): void {
  const conflict = overlaps(slot, others);
  if (conflict) {
    throw new LlmonError(409, "session_overlap", {
      sessionId: conflict.id ?? "",
      title: conflict.title,
    });
  }
}

/** Refuses sessions beyond the account's total or the week's limit, which free focus is not part of. */
export async function assertRoom(
  ownerId: string,
  weekSessions: readonly Session[],
  adding: number,
): Promise<void> {
  if (plannedSessions(weekSessions).length + adding > PLAN_LIMITS.sessionsPerWeek) {
    throw new LlmonError(409, "week_full");
  }
  if ((await repository.count(ownerId)) + adding > PLAN_LIMITS.sessions) {
    throw new LlmonError(409, "session_limit");
  }
}

/** The learner's own skill, which must still be a learning goal. */
export async function learningGoal(ownerId: string, skillId: string) {
  const skill = await skills.find(ownerId, skillId);
  if (!skill) {
    throw notFound();
  }
  if (skill.status !== "learning") {
    throw new LlmonError(409, "not_a_goal");
  }
  return skill;
}

export async function weekSessions(ownerId: string, week: readonly string[]): Promise<Session[]> {
  return repository.listBetween(ownerId, week[0]!, week[6]!);
}

const listQuerySchema = z.object({ week: calendarDate, today: calendarDate });

/** The sessions of the learner's current or next week, in time order. */
export async function list(account: Account, query: unknown): Promise<Session[]> {
  const { week: monday, today } = listQuerySchema.parse(query);
  const week = [currentWeek(today), nextWeekOf(today)].find((days) => days[0] === monday);
  if (!week) {
    throw invalidInput();
  }
  return weekSessions(account.id, week);
}

/** A session added by hand for one of the learner's goals. */
export async function create(account: Account, input: unknown): Promise<Session> {
  const fields = sessionCreateSchema.parse(input);
  const week = currentWeek(fields.today);
  assertInWeek(week, fields.date);
  await learningGoal(account.id, fields.skillId);
  const existing = await weekSessions(account.id, week);
  await assertRoom(account.id, existing, 1);
  assertFree(fields, existing);
  const [created] = await repository.createMany(account.id, [
    {
      skillId: fields.skillId,
      title: fields.title,
      outcome: fields.outcome,
      date: fields.date,
      start: fields.start,
      minutes: fields.minutes,
      priority: fields.priority,
      done: false,
      doneAt: null,
      source: "manual",
    },
  ]);
  return created!;
}

/**
 * A finished free focus: a completed session of today, whatever is planned at that time. The
 * notes and cards made in it are linked to it; those deleted meanwhile are left out.
 */
export async function recordFocus(account: Account, input: unknown): Promise<Session> {
  const { today, skillId, title, start, minutes, materialIds, cardIds } =
    freeFocusSchema.parse(input);
  currentWeek(today);
  await learningGoal(account.id, skillId);
  if ((await repository.count(account.id)) >= PLAN_LIMITS.sessions) {
    throw new LlmonError(409, "session_limit");
  }
  const [created] = await repository.createMany(account.id, [
    {
      skillId,
      title,
      outcome: "",
      date: today,
      start,
      minutes,
      priority: "normal",
      done: true,
      doneAt: new Date(),
      source: "focus",
    },
  ]);
  const session = created!;
  await materials.linkSession(account.id, materialIds, session.id);
  await cards.linkSession(account.id, cardIds, session.id);
  return session;
}

/**
 * Moves open sessions of the current week to next week, all or none: an id outside this week
 * reads as not found, and nothing moves when next week has no room for every one.
 */
export async function postpone(account: Account, input: unknown): Promise<Session[]> {
  const { today, ids } = sessionPostponeSchema.parse(input);
  const thisWeek = await weekSessions(account.id, currentWeek(today));
  const chosen = new Set(ids);
  const moving = thisWeek.filter((session) => chosen.has(session.id));
  if (moving.length !== chosen.size) {
    throw notFound();
  }
  if (moving.some((session) => session.done)) {
    throw new LlmonError(409, "not_postponable");
  }
  const nextWeek = nextWeekOf(today);
  const existing = await weekSessions(account.id, nextWeek);
  const isOverLimit =
    plannedSessions(existing).length + moving.length > PLAN_LIMITS.sessionsPerWeek;
  const slots = isOverLimit ? null : postponeSlots(moving, existing);
  if (!slots) {
    throw new LlmonError(409, "next_week_full");
  }
  await repository.moveOpen(account.id, slots);
  const stored = await weekSessions(account.id, nextWeek);
  return stored.filter((session) => chosen.has(session.id));
}

/**
 * Moves, resizes, reprioritises or completes a session; it stays in the current or next week,
 * and can be completed only in the current one. A recorded free focus stays completed. With
 * `wording`, the learner's own title, outcome, steps, result and check replace the session's,
 * without the model's quality checks; the source stays.
 */
export async function update(account: Account, id: string, input: unknown): Promise<Session> {
  const fields = sessionUpdateSchema.parse(input);
  const session = await repository.find(account.id, id);
  if (!session) {
    throw notFound();
  }
  const isReopenedFocus = isFreeFocus(session) && !fields.done;
  if (isReopenedFocus) {
    throw invalidInput();
  }
  const thisWeek = currentWeek(fields.today);
  const nextWeek = nextWeekOf(fields.today);
  const isNextWeek = nextWeek.includes(fields.date);
  const week = isNextWeek ? nextWeek : thisWeek;
  assertInWeek(week, fields.date);
  if (isNextWeek && fields.done) {
    throw new LlmonError(409, "not_this_week");
  }
  const others = (await weekSessions(account.id, week)).filter((entry) => entry.id !== id);
  const entersWeek = !week.includes(session.date);
  const isWeekFull = plannedSessions(others).length >= PLAN_LIMITS.sessionsPerWeek;
  if (entersWeek && isWeekFull && !isFreeFocus(session)) {
    throw new LlmonError(409, isNextWeek ? "next_week_full" : "week_full");
  }
  assertFree({ ...fields, id, source: session.source }, others);
  const doneAt = !fields.done
    ? null
    : session.done && session.doneAt
      ? new Date(session.doneAt)
      : new Date();
  const updated = await repository.update(account.id, id, {
    ...changedWording(session, fields),
    date: fields.date,
    start: fields.start,
    minutes: fields.minutes,
    priority: fields.priority,
    done: fields.done,
    doneAt,
  });
  if (!updated) {
    throw notFound();
  }
  return updated;
}

/**
 * The wording and steps an update saves. Steps always add up to the session's duration: edited
 * steps are fitted to it, and a resized session's own steps are fitted again. Steps that would
 * fall below the minimum after fitting are refused rather than saved short.
 */
function changedWording(
  session: Session,
  fields: SessionUpdateFields,
): Partial<Pick<Session, "title" | "outcome" | "steps" | "deliverable" | "doneWhen">> {
  const { wording, minutes } = fields;
  if (!wording) {
    const isResizedWithSteps = minutes !== session.minutes && session.steps.length > 0;
    return isResizedWithSteps ? { steps: fitSteps(session.steps, minutes) } : {};
  }
  const steps = fitSteps(wording.steps, minutes);
  const hasTooFewFittedSteps = wording.steps.length > 0 && steps.length < PLAN_LIMITS.minSteps;
  if (hasTooFewFittedSteps) {
    throw new LlmonError(400, "invalid_input");
  }
  return {
    title: wording.title,
    outcome: wording.outcome,
    steps,
    deliverable: wording.deliverable,
    doneWhen: wording.doneWhen,
  };
}

/**
 * The evidence of a completed session, in any week: only the note and link change. A session
 * that is not complete keeps everything.
 */
export async function saveEvidence(account: Account, id: string, input: unknown): Promise<Session> {
  const { note, link } = sessionEvidenceSchema.parse(input);
  const session = await repository.find(account.id, id);
  if (!session) {
    throw notFound();
  }
  if (!session.done) {
    throw new LlmonError(409, "not_complete");
  }
  const updated = await repository.updateEvidence(account.id, id, {
    evidenceNote: note,
    evidenceLink: link,
  });
  if (!updated) {
    // Reopened between the read and the write.
    throw new LlmonError(409, "not_complete");
  }
  return updated;
}

export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  await materials.unlinkSession(account.id, id);
  await cards.unlinkSessions(account.id, [id]);
  return { id };
}
