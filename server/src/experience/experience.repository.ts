import { experienceSchema, type Experience } from "@llmon/shared";
import ExperienceModel, { type ExperienceRecord } from "../models/experience.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = ExperienceRecord & { _id: unknown };
export type ExperienceFields = Omit<ExperienceRecord, "ownerId" | "createdAt" | "updatedAt">;

function toExperience(record: Stored): Experience {
  return experienceSchema.parse({
    id: String(record._id),
    organization: record.organization ?? "",
    role: record.role ?? "",
    start: record.start ?? null,
    end: record.end ?? null,
    ongoing: Boolean(record.ongoing),
    description: record.description ?? "",
    skills: Array.isArray(record.skills)
      ? record.skills.filter((skill): skill is string => typeof skill === "string")
      : [],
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
