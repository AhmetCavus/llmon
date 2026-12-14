import {
  KNOWLEDGE_KINDS,
  KNOWLEDGE_STATES,
  knowledgeItemSchema,
  knowledgeKey,
  type KnowledgeItem,
} from "@llmon/shared";
import KnowledgeModel, { type KnowledgeRecord } from "../models/knowledge.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = KnowledgeRecord & { _id: unknown };
export type KnowledgeFields = Pick<
  KnowledgeItem,
  "name" | "kind" | "state" | "note" | "skillIds" | "roleIds"
>;

const idsOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];

/** A type or state this version does not know reads as the first one, not as an error. */
const known = <T extends string>(values: readonly T[], value: string): T =>
  values.find((entry) => entry === value) ?? values[0]!;

function toItem(record: Stored): KnowledgeItem {
  return knowledgeItemSchema.parse({
    id: String(record._id),
    name: record.name,
    key: record.key,
    kind: known(KNOWLEDGE_KINDS, record.kind),
    state: known(KNOWLEDGE_STATES, record.state),
    note: record.note ?? "",
    skillIds: idsOf(record.skillIds),
    roleIds: idsOf(record.roleIds),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/** The unique `(ownerId, key)` index: one item per name and learner, whatever its type. */
export async function ensureIndexes(): Promise<void> {
  await KnowledgeModel.model.collection.createIndex(
    { ownerId: 1, key: 1 },
    { unique: true, name: "owner_knowledge_key" },
  );
}

/** Whether an error is the unique index refusing a second item of the same name. */
export function isDuplicateKey(error: unknown): boolean {
  return Boolean(
    error && typeof error === "object" && (error as { code?: unknown }).code === 11000,
  );
}

export async function list(ownerId: string): Promise<KnowledgeItem[]> {
  const records = await KnowledgeModel.model
    .find({ ownerId })
    .sort({ key: 1 })
    .limit(1000)
    .lean<Stored[]>();
  return records.map(toItem);
}

export async function find(ownerId: string, id: string): Promise<KnowledgeItem | null> {
  const record = await KnowledgeModel.model.findOne(ownedRecord(ownerId, id)).lean<Stored | null>();
  return record ? toItem(record) : null;
}

export async function create(ownerId: string, fields: KnowledgeFields): Promise<KnowledgeItem> {
  const now = new Date();
  const created = await KnowledgeModel.model.create({
    ...fields,
    key: knowledgeKey(fields.name),
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  return toItem(created.toObject() as Stored);
}

export async function update(
  ownerId: string,
  id: string,
  fields: KnowledgeFields,
): Promise<KnowledgeItem | null> {
  const record = await KnowledgeModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { ...fields, key: knowledgeKey(fields.name), updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toItem(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await KnowledgeModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/** Adds skills and roles to an item; what it already has stays. */
export async function addLinks(
  ownerId: string,
  id: string,
  skillIds: readonly string[],
  roleIds: readonly string[],
): Promise<KnowledgeItem | null> {
  const record = await KnowledgeModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      {
        $addToSet: { skillIds: { $each: [...skillIds] }, roleIds: { $each: [...roleIds] } },
        $set: { updatedAt: new Date() },
      },
      { new: true },
    )
    .lean<Stored | null>();
  return record ? toItem(record) : null;
}

/** Makes `ids` exactly the items linked to one skill or role; other links stay. */
export async function setLinks(
  ownerId: string,
  field: "skillIds" | "roleIds",
  linkedId: string,
  ids: readonly string[],
): Promise<void> {
  const updatedAt = new Date();
  await KnowledgeModel.model.updateMany(
    { ownerId, _id: { $in: [...ids] }, [field]: { $ne: linkedId } },
    { $addToSet: { [field]: linkedId }, $set: { updatedAt } },
  );
  await KnowledgeModel.model.updateMany(
    { ownerId, _id: { $nin: [...ids] }, [field]: linkedId },
    { $pull: { [field]: linkedId }, $set: { updatedAt } },
  );
}

/** A deleted skill is removed from every item it was linked to. */
export async function unlinkSkill(ownerId: string, skillId: string): Promise<void> {
  await KnowledgeModel.model.updateMany(
    { ownerId, skillIds: skillId },
    { $pull: { skillIds: skillId } },
  );
}

/** A deleted role is removed from every item it was linked to. */
export async function unlinkRole(ownerId: string, roleId: string): Promise<void> {
  await KnowledgeModel.model.updateMany(
    { ownerId, roleIds: roleId },
    { $pull: { roleIds: roleId } },
  );
}
