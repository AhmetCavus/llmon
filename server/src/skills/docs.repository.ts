import { skillDocSchema, type SkillDoc } from "@llmon/shared";
import SkillDocModel, { type SkillDocRecord } from "../models/skillDoc.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = SkillDocRecord & { _id: unknown };
export type SkillDocFields = Pick<SkillDocRecord, "label" | "text">;

function toDoc(record: Stored): SkillDoc {
  return skillDocSchema.parse({
    id: String(record._id),
    skillId: record.skillId,
    label: record.label,
    text: record.text,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/** Documentation is read by skill, and removed with it. */
export async function ensureIndexes(): Promise<void> {
  await SkillDocModel.model.collection.createIndex(
    { ownerId: 1, skillId: 1 },
    { name: "owner_skill_doc" },
  );
}

/** The learner's documentation, or one skill's, in the order it was added. */
export async function list(ownerId: string, skillId?: string): Promise<SkillDoc[]> {
  const records = await SkillDocModel.model
    .find(skillId ? { ownerId, skillId } : { ownerId })
    .sort({ createdAt: 1, _id: 1 })
    .lean<Stored[]>();
  return records.map(toDoc);
}

/** Only which entries there are, without their texts. */
export async function labels(ownerId: string): Promise<Pick<SkillDoc, "skillId" | "label">[]> {
  const records = await SkillDocModel.model
    .find({ ownerId }, { skillId: 1, label: 1 })
    .sort({ createdAt: 1, _id: 1 })
    .lean<Pick<Stored, "skillId" | "label">[]>();
  return records.map(({ skillId, label }) => ({ skillId, label }));
}

/** How many entries the learner has, overall or for one skill. */
export async function count(ownerId: string, skillId?: string): Promise<number> {
  return SkillDocModel.model.countDocuments(skillId ? { ownerId, skillId } : { ownerId });
}

export async function create(
  ownerId: string,
  skillId: string,
  fields: SkillDocFields,
): Promise<SkillDoc> {
  const now = new Date();
  const created = await SkillDocModel.model.create({
    ...fields,
    ownerId,
    skillId,
    createdAt: now,
    updatedAt: now,
  });
  return toDoc(created.toObject() as Stored);
}

export async function update(
  ownerId: string,
  skillId: string,
  id: string,
  fields: SkillDocFields,
): Promise<SkillDoc | null> {
  const record = await SkillDocModel.model
    .findOneAndUpdate(
      { ...ownedRecord(ownerId, id), skillId },
      { ...fields, updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toDoc(record) : null;
}

export async function remove(ownerId: string, skillId: string, id: string): Promise<boolean> {
  const result = await SkillDocModel.model.deleteOne({ ...ownedRecord(ownerId, id), skillId });
  return result.deletedCount > 0;
}

/** Removes the documentation of a deleted skill. */
export async function removeForSkill(ownerId: string, skillId: string): Promise<void> {
  await SkillDocModel.model.deleteMany({ ownerId, skillId });
}
