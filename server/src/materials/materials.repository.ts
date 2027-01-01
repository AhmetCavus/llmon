import {
  MATERIAL_KINDS,
  materialSchema,
  materialTagSchema,
  type Material,
  type MaterialKind,
  type MaterialTag,
} from "@llmon/shared";
import MaterialModel, { type MaterialRecord } from "../models/material.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = MaterialRecord & { _id: unknown };
export type MaterialFields = {
  kind: MaterialKind;
  label: string;
  text: string;
  tags: MaterialTag[];
  skillIds: string[];
  roleIds: string[];
};

const idsOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];

/** Stored tags that no longer match the contract are dropped, not reported as errors. */
const tagsOf = (value: unknown): MaterialTag[] =>
  (Array.isArray(value) ? value : []).flatMap((entry) => {
    const parsed = materialTagSchema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });

function toMaterial(record: Stored): Material {
  return materialSchema.parse({
    id: String(record._id),
    kind: (MATERIAL_KINDS as readonly string[]).includes(record.kind) ? record.kind : "note",
    label: record.label,
    text: record.text ?? "",
    tags: tagsOf(record.tags),
    sessionId: record.sessionId ?? null,
    skillIds: idsOf(record.skillIds),
    roleIds: idsOf(record.roleIds),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/** Materials are listed newest first and read by session in Focus. */
export async function ensureIndexes(): Promise<void> {
  await MaterialModel.model.collection.createIndex(
    { ownerId: 1, updatedAt: -1 },
    { name: "owner_material_updated" },
  );
  await MaterialModel.model.collection.createIndex(
    { ownerId: 1, sessionId: 1 },
    { name: "owner_material_session" },
  );
}

/** The learner's materials, or those of one session, newest first. */
export async function list(ownerId: string, sessionId?: string): Promise<Material[]> {
  const filter = sessionId ? { ownerId, sessionId } : { ownerId };
  const records = await MaterialModel.model
    .find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .lean<Stored[]>();
  return records.map(toMaterial);
}

export async function count(ownerId: string): Promise<number> {
  return MaterialModel.model.countDocuments({ ownerId });
}

export async function find(ownerId: string, id: string): Promise<Material | null> {
  const record = await MaterialModel.model.findOne(ownedRecord(ownerId, id)).lean<Stored | null>();
  return record ? toMaterial(record) : null;
}

/** Every tag the learner uses, in the spelling each first had. */
export async function tags(ownerId: string): Promise<MaterialTag[]> {
  const records = await MaterialModel.model
    .find({ ownerId, "tags.0": { $exists: true } }, { tags: 1, createdAt: 1 })
    .sort({ createdAt: 1 })
    .lean<Pick<Stored, "tags">[]>();
  return records.flatMap((record) => tagsOf(record.tags));
}

export async function create(
  ownerId: string,
  fields: MaterialFields & { sessionId: string | null },
): Promise<Material> {
  const now = new Date();
  const created = await MaterialModel.model.create({
    ...fields,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  return toMaterial(created.toObject() as Stored);
}

export async function update(
  ownerId: string,
  id: string,
  fields: MaterialFields,
): Promise<Material | null> {
  const record = await MaterialModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { ...fields, updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toMaterial(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await MaterialModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/** The ids among `ids` that are materials of the learner. */
export async function ownedIds(ownerId: string, ids: readonly string[]): Promise<Set<string>> {
  const records = await MaterialModel.model
    .find({ ownerId, _id: { $in: [...ids] } }, { _id: 1 })
    .lean<{ _id: unknown }[]>();
  return new Set(records.map((record) => String(record._id)));
}

/** Adds skills and roles to several materials; what they already have stays. */
export async function assign(
  ownerId: string,
  ids: readonly string[],
  skillIds: readonly string[],
  roleIds: readonly string[],
): Promise<void> {
  await MaterialModel.model.updateMany(
    { ownerId, _id: { $in: [...ids] } },
    {
      $addToSet: { skillIds: { $each: [...skillIds] }, roleIds: { $each: [...roleIds] } },
      $set: { updatedAt: new Date() },
    },
  );
}

/** Links materials without a session to the one that records their free focus. */
export async function linkSession(
  ownerId: string,
  ids: readonly string[],
  sessionId: string,
): Promise<void> {
  await MaterialModel.model.updateMany(
    { ownerId, _id: { $in: [...ids] }, sessionId: null },
    { $set: { sessionId } },
  );
}

/** A deleted session's materials stay, without the link. */
export async function unlinkSession(ownerId: string, sessionId: string): Promise<void> {
  await unlinkSessions(ownerId, [sessionId]);
}

/** The materials of several deleted sessions stay, without the link. */
export async function unlinkSessions(
  ownerId: string,
  sessionIds: readonly string[],
): Promise<void> {
  if (sessionIds.length === 0) {
    return;
  }
  await MaterialModel.model.updateMany(
    { ownerId, sessionId: { $in: [...sessionIds] } },
    { $set: { sessionId: null } },
  );
}

/** A deleted skill is removed from every material it was assigned to. */
export async function unlinkSkill(ownerId: string, skillId: string): Promise<void> {
  await MaterialModel.model.updateMany(
    { ownerId, skillIds: skillId },
    { $pull: { skillIds: skillId } },
  );
}

/** A deleted role is removed from every material it was assigned to. */
export async function unlinkRole(ownerId: string, roleId: string): Promise<void> {
  await MaterialModel.model.updateMany(
    { ownerId, roleIds: roleId },
    { $pull: { roleIds: roleId } },
  );
}
