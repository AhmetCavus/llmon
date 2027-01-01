import { sessionSchema, type Session } from "@llmon/shared";
import SessionModel, { type SessionRecord } from "../models/session.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = SessionRecord & { _id: unknown };
type Optional = "steps" | "deliverable" | "doneWhen" | "resourceIds" | Evidence;
type Evidence = "evidenceNote" | "evidenceLink";
export type SessionFields = Omit<SessionRecord, "ownerId" | "createdAt" | "updatedAt" | Optional> &
  Partial<Pick<SessionRecord, Optional>>;

function toSession(record: Stored): Session {
  return sessionSchema.parse({
    id: String(record._id),
    skillId: record.skillId,
    title: record.title,
    outcome: record.outcome ?? "",
    date: record.date,
    start: record.start,
    minutes: record.minutes,
    priority: record.priority,
    done: Boolean(record.done),
    doneAt: record.doneAt ? record.doneAt.toISOString() : null,
    source: record.source,
    steps: Array.isArray(record.steps) ? record.steps : [],
    deliverable: record.deliverable ?? "",
    doneWhen: record.doneWhen ?? "",
    resourceIds: Array.isArray(record.resourceIds) ? record.resourceIds : [],
    evidenceNote: record.evidenceNote ?? "",
    evidenceLink: record.evidenceLink ?? "",
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/**
 * Sessions are read by week, so `(ownerId, date)` is indexed; a plan reads a goal's completed
 * sessions, so `(ownerId, skillId, done)` is too.
 */
export async function ensureIndexes(): Promise<void> {
  await SessionModel.model.collection.createIndex(
    { ownerId: 1, date: 1 },
    { name: "owner_session_date" },
  );
  await SessionModel.model.collection.createIndex(
    { ownerId: 1, skillId: 1, done: 1 },
    { name: "owner_session_skill_done" },
  );
}

/** The title and date of each of the given sessions of the learner, by id. */
export async function summaries(
  ownerId: string,
  ids: readonly string[],
): Promise<Map<string, { title: string; date: string }>> {
  if (ids.length === 0) {
    return new Map();
  }
  const records = await SessionModel.model
    .find({ ownerId, _id: { $in: [...ids] } }, { title: 1, date: 1 })
    .lean<Pick<Stored, "_id" | "title" | "date">[]>();
  return new Map(
    records.map((record) => [String(record._id), { title: record.title, date: record.date }]),
  );
}

/** The most recent completed sessions of one goal's plans, newest first, without free focus. */
export async function listDoneForSkill(
  ownerId: string,
  skillId: string,
  limit: number,
): Promise<Session[]> {
  const records = await SessionModel.model
    .find({ ownerId, skillId, done: true, source: { $ne: "focus" } })
    .sort({ date: -1, start: -1 })
    .limit(limit)
    .lean<Stored[]>();
  return records.map(toSession);
}

/** Sessions from `from` to `to` (inclusive, `YYYY-MM-DD`). */
export async function listBetween(ownerId: string, from: string, to: string): Promise<Session[]> {
  const records = await SessionModel.model
    .find({ ownerId, date: { $gte: from, $lte: to } })
    .sort({ date: 1, start: 1 })
    .limit(500)
    .lean<Stored[]>();
  return records.map(toSession);
}

export async function count(ownerId: string): Promise<number> {
  return SessionModel.model.countDocuments({ ownerId });
}

/** How many sessions a skill has, in any week. */
export async function countForSkill(ownerId: string, skillId: string): Promise<number> {
  return SessionModel.model.countDocuments({ ownerId, skillId });
}

export async function find(ownerId: string, id: string): Promise<Session | null> {
  const record = await SessionModel.model.findOne(ownedRecord(ownerId, id)).lean<Stored | null>();
  return record ? toSession(record) : null;
}

export async function createMany(ownerId: string, entries: SessionFields[]): Promise<Session[]> {
  if (entries.length === 0) {
    return [];
  }
  const now = new Date();
  const created = await SessionModel.model.insertMany(
    entries.map((entry) => ({ ...entry, ownerId, createdAt: now, updatedAt: now })),
  );
  return created.map((record) => toSession(record.toObject() as Stored));
}

export async function update(
  ownerId: string,
  id: string,
  fields: Partial<SessionFields>,
): Promise<Session | null> {
  const record = await SessionModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { ...fields, updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toSession(record) : null;
}

/** Moves sessions that are still open to their new day and time. */
export async function moveOpen(
  ownerId: string,
  slots: ReadonlyMap<string, { date: string; start: string }>,
): Promise<void> {
  const updatedAt = new Date();
  await Promise.all(
    [...slots].map(([id, { date, start }]) =>
      SessionModel.model.updateOne(
        { ...ownedRecord(ownerId, id), done: false },
        { date, start, updatedAt },
      ),
    ),
  );
}

/**
 * Sets the evidence of a session that is still complete, in any week; null when the session
 * is missing, another account's or no longer complete.
 */
export async function updateEvidence(
  ownerId: string,
  id: string,
  fields: Pick<SessionRecord, Evidence>,
): Promise<Session | null> {
  const record = await SessionModel.model
    .findOneAndUpdate(
      { ...ownedRecord(ownerId, id), done: true },
      {
        evidenceNote: fields.evidenceNote,
        evidenceLink: fields.evidenceLink,
        updatedAt: new Date(),
      },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toSession(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await SessionModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/** Removes every session of a deleted skill and returns their ids. */
export async function removeForSkill(ownerId: string, skillId: string): Promise<string[]> {
  const records = await SessionModel.model
    .find({ ownerId, skillId }, { _id: 1 })
    .lean<{ _id: unknown }[]>();
  await SessionModel.model.deleteMany({ ownerId, skillId });
  return records.map((record) => String(record._id));
}
