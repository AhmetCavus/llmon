import { questionSchema, type Question } from "@llmon/shared";
import type { Types } from "mongoose";
import QuestionModel, { type QuestionRecord } from "../models/question.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = QuestionRecord & { _id: unknown };
export type QuestionFields = Omit<QuestionRecord, "ownerId" | "createdAt" | "updatedAt">;

function toQuestion(record: Stored): Question {
  return questionSchema.parse({
    id: String(record._id),
    text: record.text,
    answers: record.answers,
    skillId: record.skillId ?? null,
    box: record.box ?? 0,
    due: record.due,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/** Questions are listed newest first. */
export async function ensureIndexes(): Promise<void> {
  await QuestionModel.model.collection.createIndex(
    { ownerId: 1, createdAt: -1 },
    { name: "owner_question_created" },
  );
}

/** The learner's questions, newest first; with `skillId` only those of that skill. */
export async function list(ownerId: string, skillId?: string): Promise<Question[]> {
  const records = await QuestionModel.model
    .find({ ownerId, ...(skillId && { skillId }) })
    .sort({ createdAt: -1, _id: -1 })
    .lean<Stored[]>();
  return records.map(toQuestion);
}

export async function count(ownerId: string): Promise<number> {
  return QuestionModel.model.countDocuments({ ownerId });
}

export async function find(ownerId: string, id: string): Promise<Question | null> {
  const record = await QuestionModel.model.findOne(ownedRecord(ownerId, id)).lean<Stored | null>();
  return record ? toQuestion(record) : null;
}

export async function create(ownerId: string, fields: QuestionFields): Promise<Question> {
  const now = new Date();
  const created = await QuestionModel.model.create({
    ...fields,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  return toQuestion(created.toObject() as Stored);
}

/** Stores a question under the given id unless there is one already. */
export async function insertMissing(id: Types.ObjectId, record: QuestionRecord): Promise<void> {
  await QuestionModel.model.collection.updateOne(
    { _id: id },
    { $setOnInsert: record },
    { upsert: true },
  );
}

/** Stores only the given fields, so a quiz answer cannot undo an edit made at the same time. */
export async function update(
  ownerId: string,
  id: string,
  fields: Partial<QuestionFields>,
): Promise<Question | null> {
  const record = await QuestionModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { ...fields, updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toQuestion(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await QuestionModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/** The questions of a deleted skill stay, without the link. */
export async function unlinkSkill(ownerId: string, skillId: string): Promise<void> {
  await QuestionModel.model.updateMany({ ownerId, skillId }, { $set: { skillId: null } });
}
