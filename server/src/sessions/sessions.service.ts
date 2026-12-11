import {
  calendarDate,
  fitSteps,
  isPlausibleToday,
  overlaps,
  PLAN_LIMITS,
  sessionCreateSchema,
  sessionEvidenceSchema,
  sessionUpdateSchema,
  weekOf,
  type Session,
  type Slot,
} from "@llmon/shared";
import { z } from "zod";
import * as materials from "../materials/materials.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import * as skills from "../skills/skills.repository.js";
import * as repository from "./sessions.repository.js";

type SessionUpdateFields = z.output<typeof sessionUpdateSchema>;

/**
 * Sessions of the learner's current week. The browser sends its local `today`; it is accepted
 * within one day of the server's date, and every new or moved session must lie in its week.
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
  slot: Slot & { id?: string },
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

/** Refuses sessions beyond the account's total or the week's limit. */
export async function assertRoom(
  ownerId: string,
  weekSessions: readonly Session[],
  adding: number,
): Promise<void> {
  if (weekSessions.length + adding > PLAN_LIMITS.sessionsPerWeek) {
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

/** The sessions of the learner's current week, in time order. */
export async function list(account: Account, query: unknown): Promise<Session[]> {
  const { week: monday, today } = listQuerySchema.parse(query);
  const week = currentWeek(today);
  if (week[0] !== monday) {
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
 * Moves, resizes, reprioritises or completes a session; it stays in the current week. With
 * `wording`, the learner's own title, outcome, steps, result and check replace the session's,
 * without the model's quality checks; the source stays.
 */
export async function update(account: Account, id: string, input: unknown): Promise<Session> {
  const fields = sessionUpdateSchema.parse(input);
  const session = await repository.find(account.id, id);
  if (!session) {
    throw notFound();
  }
  const week = currentWeek(fields.today);
  assertInWeek(week, fields.date);
  assertFree({ ...fields, id }, await weekSessions(account.id, week));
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
  return { id };
}
