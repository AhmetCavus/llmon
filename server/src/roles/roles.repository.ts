import {
  DEFAULT_ROLE_RELATION,
  ROLE_RELATIONS,
  roleRequirementSchema,
  skillKey,
  skillRoleSchema,
  type RoleRequirement,
  type SkillRole,
} from "@llmon/shared";
import { Types } from "mongoose";
import RoleModel, { type RoleRecord } from "../models/role.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = RoleRecord & { _id: unknown };
export type RoleFields = Pick<SkillRole, "name" | "relation" | "description" | "requirements">;

/** Stored requirements that no longer match the contract are dropped, not reported as errors. */
const requirementsOf = (value: unknown): RoleRequirement[] =>
  (Array.isArray(value) ? value : []).flatMap((entry) => {
    const parsed = roleRequirementSchema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });

function toRole(record: Stored): SkillRole {
  return skillRoleSchema.parse({
    id: String(record._id),
    name: record.name,
    key: record.key,
    relation: (ROLE_RELATIONS as readonly string[]).includes(record.relation)
      ? record.relation
      : DEFAULT_ROLE_RELATION,
    description: record.description ?? "",
    requirements: requirementsOf(record.requirements),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/** The unique `(ownerId, key)` index: one role per name and learner. */
export async function ensureIndexes(): Promise<void> {
  await RoleModel.model.collection.createIndex(
    { ownerId: 1, key: 1 },
    { unique: true, name: "owner_role_key" },
  );
}

/** Whether an error is the unique index refusing a second role of the same name. */
export function isDuplicateKey(error: unknown): boolean {
  return Boolean(
    error && typeof error === "object" && (error as { code?: unknown }).code === 11000,
  );
}

export async function list(ownerId: string): Promise<SkillRole[]> {
  const records = await RoleModel.model.find({ ownerId }).limit(200).lean<Stored[]>();
  return records.map(toRole);
}

export async function count(ownerId: string): Promise<number> {
  return RoleModel.model.countDocuments({ ownerId });
}

export async function find(ownerId: string, id: string): Promise<SkillRole | null> {
  const record = await RoleModel.model.findOne(ownedRecord(ownerId, id)).lean<Stored | null>();
  return record ? toRole(record) : null;
}

/** An id for a role about to be created, so skills added with it can name it as source. */
export function newId(): string {
  return new Types.ObjectId().toHexString();
}

export async function create(
  ownerId: string,
  fields: RoleFields,
  id: string = newId(),
): Promise<SkillRole> {
  const now = new Date();
  const created = await RoleModel.model.create({
    _id: id,
    ...fields,
    key: skillKey(fields.name),
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  return toRole(created.toObject() as Stored);
}

export async function update(
  ownerId: string,
  id: string,
  fields: RoleFields,
): Promise<SkillRole | null> {
  const record = await RoleModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { ...fields, key: skillKey(fields.name), updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toRole(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await RoleModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/**
 * Unlinks a deleted skill from every role of the learner; the requirements stay under their
 * skill name and count as open.
 */
export async function unlinkSkill(ownerId: string, skillId: string): Promise<void> {
  await RoleModel.model.updateMany(
    { ownerId, "requirements.skillId": skillId },
    {
      $set: { "requirements.$[linked].skillId": null, updatedAt: new Date() },
    },
    { arrayFilters: [{ "linked.skillId": skillId }] },
  );
}
