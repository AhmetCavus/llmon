import { experienceSchema, skillKey, skillKeys, type Experience, type Skill } from "@llmon/shared";
import { Types } from "mongoose";
import ExperienceModel, { type ExperienceRecord } from "../models/experience.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = Omit<ExperienceRecord, "skills"> & { _id: unknown; skills: unknown };
export type ExperienceFields = Omit<ExperienceRecord, "ownerId" | "createdAt" | "updatedAt">;

/** Index the owner's names and aliases once for the whole import. */
export function skillReferences(profile: readonly Skill[]) {
  const ids = new Map<string, Types.ObjectId>();
  for (const skill of profile) {
    const id = new Types.ObjectId(skill.id);
    for (const key of skillKeys(skill)) {
      if (!ids.has(key)) ids.set(key, id);
    }
  }
  return (names: readonly string[]): ExperienceRecord["skills"] =>
    names.map((name) => {
      const key = skillKey(name);
      return { name, key, ref: ids.get(key) };
    });
}

/** Entries saved before skill references contain plain strings until their next edit. */
function skillNames(skills: unknown): string[] {
  if (!Array.isArray(skills)) return [];
  return skills.flatMap((skill: unknown) => {
    if (typeof skill === "string") return [skill];
    if (skill && typeof skill === "object" && "name" in skill && typeof skill.name === "string") {
      return [skill.name];
    }
    return [];
  });
}

function toExperience(record: Stored): Experience {
  return experienceSchema.parse({
    id: String(record._id),
    organization: record.organization ?? "",
    role: record.role ?? "",
    start: record.start ?? null,
    end: record.end ?? null,
    ongoing: Boolean(record.ongoing),
    description: record.description ?? "",
    skills: skillNames(record.skills),
    source: record.source === "cv" ? "cv" : "manual",
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

export async function list(ownerId: string): Promise<Experience[]> {
  const records = await ExperienceModel.model.find({ ownerId }).limit(500).lean<Stored[]>();
  return records.map(toExperience);
}

export async function count(ownerId: string): Promise<number> {
  return ExperienceModel.model.countDocuments({ ownerId });
}

/** The ids among `ids` that belong to the learner. */
export async function ownedIds(ownerId: string, ids: readonly string[]): Promise<Set<string>> {
  if (ids.length === 0) {
    return new Set();
  }
  const records = await ExperienceModel.model
    .find({ ownerId, _id: { $in: [...new Set(ids)] } }, { _id: 1 })
    .lean<{ _id: unknown }[]>();
  return new Set(records.map((record) => String(record._id)));
}

export async function create(ownerId: string, fields: ExperienceFields): Promise<Experience> {
  const now = new Date();
  const created = await ExperienceModel.model.create({
    ...fields,
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  return toExperience(created.toObject() as Stored);
}

export async function createMany(
  ownerId: string,
  list: readonly ExperienceFields[],
): Promise<Experience[]> {
  if (list.length === 0) {
    return [];
  }
  const now = new Date();
  const created = await ExperienceModel.model.insertMany(
    list.map((fields) => ({ ...fields, ownerId, createdAt: now, updatedAt: now })),
  );
  return created.map((record) => toExperience(record.toObject() as Stored));
}

/** Only the owner's record matches, so another account's id behaves like an unknown one. */
export async function update(
  ownerId: string,
  id: string,
  fields: Omit<ExperienceFields, "source">,
): Promise<Experience | null> {
  const record = await ExperienceModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { ...fields, updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toExperience(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await ExperienceModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/** Imported skills are created after their evidence, once the entry ids are known. */
export async function linkImportedSkill(ownerId: string, skill: Skill): Promise<void> {
  if (!skill.experienceIds.length) return;
  await ExperienceModel.model.updateMany(
    { ownerId, _id: { $in: skill.experienceIds }, "skills.key": skill.key },
    { $set: { "skills.$[match].ref": skill.id } },
    { arrayFilters: [{ "match.key": skill.key, "match.ref": { $exists: false } }] },
  );
}

export async function unlinkSkill(ownerId: string, skillId: string): Promise<void> {
  await ExperienceModel.model.updateMany(
    { ownerId, "skills.ref": skillId },
    { $unset: { "skills.$[linked].ref": "" } },
    { arrayFilters: [{ "linked.ref": skillId }] },
  );
}
