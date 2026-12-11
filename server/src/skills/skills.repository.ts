import {
  fallbackSkillColor,
  milestoneSchema,
  SKILL_COLORS,
  skillKey,
  skillSchema,
  type Skill,
  type SkillSource,
} from "@llmon/shared";
import SkillModel, { type SkillRecord } from "../models/skill.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = SkillRecord & { _id: unknown };
export type SkillFields = Omit<
  SkillRecord,
  "ownerId" | "key" | "createdAt" | "updatedAt" | "strategy" | "color" | "milestones"
> & { strategy?: SkillRecord["strategy"]; color?: string; milestones?: SkillRecord["milestones"] };

/** Stored milestones that no longer match the contract are dropped, not reported as errors. */
const milestonesOf = (value: unknown): Skill["milestones"] =>
  (Array.isArray(value) ? value : []).flatMap((entry) => {
    const parsed = milestoneSchema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });

function toSkill(record: Stored): Skill {
  return skillSchema.parse({
    id: String(record._id),
    name: record.name,
    key: record.key,
    aliases: Array.isArray(record.aliases) ? record.aliases : [],
    level: record.level,
    target: record.target,
    status: record.status,
    outcome: record.outcome ?? "",
    evidenceNote: record.evidenceNote ?? "",
    experienceIds: Array.isArray(record.experienceIds) ? record.experienceIds : [],
    strategy: record.strategy && typeof record.strategy === "object" ? record.strategy : null,
    color: (SKILL_COLORS as readonly string[]).includes(record.color)
      ? record.color
      : fallbackSkillColor(String(record._id)),
    milestones: milestonesOf(record.milestones),
    sources: Array.isArray(record.sources) ? record.sources : [],
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/** The unique `(ownerId, key)` index: one skill per name and learner. */
export async function ensureIndexes(): Promise<void> {
  await SkillModel.model.collection.createIndex(
    { ownerId: 1, key: 1 },
    { unique: true, name: "owner_skill_key" },
  );
}

/** Whether an error is the unique index refusing a second skill of the same name. */
export function isDuplicateKey(error: unknown): boolean {
  return Boolean(
    error && typeof error === "object" && (error as { code?: unknown }).code === 11000,
  );
}

export async function list(ownerId: string): Promise<Skill[]> {
  const records = await SkillModel.model.find({ ownerId }).limit(1000).lean<Stored[]>();
  return records.map(toSkill);
}

export async function count(ownerId: string): Promise<number> {
  return SkillModel.model.countDocuments({ ownerId });
}

export async function find(ownerId: string, id: string): Promise<Skill | null> {
  const record = await SkillModel.model.findOne(ownedRecord(ownerId, id)).lean<Stored | null>();
  return record ? toSkill(record) : null;
}

export async function create(ownerId: string, fields: SkillFields): Promise<Skill> {
  const now = new Date();
  const created = await SkillModel.model.create({
    ...fields,
    key: skillKey(fields.name),
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  return toSkill(created.toObject() as Stored);
}

export async function update(
  ownerId: string,
  id: string,
  fields: Partial<SkillFields>,
): Promise<Skill | null> {
  const record = await SkillModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      {
        ...fields,
        ...(fields.name ? { key: skillKey(fields.name) } : {}),
        updatedAt: new Date(),
      },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toSkill(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await SkillModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/** Which of these ids are skills of the learner. */
export async function ownedIds(ownerId: string, ids: readonly string[]): Promise<Set<string>> {
  const records = await SkillModel.model
    .find({ ownerId, _id: { $in: ids } }, { _id: 1 })
    .lean<{ _id: unknown }[]>();
  return new Set(records.map((record) => String(record._id)));
}

export async function setStatus(
  ownerId: string,
  ids: readonly string[],
  status: Skill["status"],
): Promise<void> {
  await SkillModel.model.updateMany(
    { ownerId, _id: { $in: ids } },
    { $set: { status, updatedAt: new Date() } },
    { runValidators: true },
  );
}

export async function removeMany(ownerId: string, ids: readonly string[]): Promise<void> {
  await SkillModel.model.deleteMany({ ownerId, _id: { $in: ids } });
}

/**
 * After a role requirement was edited so that its id changed, the skills added for it name
 * the new id as their source.
 */
export async function renameRoleSource(
  ownerId: string,
  roleId: string,
  from: string,
  to: string,
): Promise<void> {
  await SkillModel.model.updateMany(
    { ownerId, sources: { $elemMatch: { kind: "role", roleId, requirementId: from } } },
    { $set: { "sources.$[source].requirementId": to } },
    {
      arrayFilters: [
        { "source.kind": "role", "source.roleId": roleId, "source.requirementId": from },
      ],
    },
  );
}

/** Removes a deleted experience entry from the evidence of every skill that cited it. */
export async function removeExperience(ownerId: string, experienceId: string): Promise<void> {
  await SkillModel.model.updateMany(
    { ownerId, experienceIds: experienceId },
    { $pull: { experienceIds: experienceId }, $set: { updatedAt: new Date() } },
  );
}

/** Adds sources and experience ids without duplicates. */
export function mergeEvidence(
  skill: Pick<Skill, "experienceIds" | "sources">,
  experienceIds: readonly string[],
  sources: readonly SkillSource[],
): Pick<Skill, "experienceIds" | "sources"> {
  const sameSource = (a: SkillSource, b: SkillSource) =>
    a.kind === b.kind &&
    a.briefId === b.briefId &&
    a.roleId === b.roleId &&
    a.requirementId === b.requirementId;
  return {
    experienceIds: [...new Set([...skill.experienceIds, ...experienceIds])].slice(0, 40),
    sources: [
      ...skill.sources,
      ...sources.filter(
        (source) => !skill.sources.some((existing) => sameSource(existing, source)),
      ),
    ].slice(-20),
  };
}
