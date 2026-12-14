import { resourceSchema, type Resource, type Suggestion } from "@llmon/shared";
import ResourceModel, { type ResourceRecord } from "../models/resource.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = ResourceRecord & { _id: unknown };

function toResource(record: Stored): Resource {
  return resourceSchema.parse({
    id: String(record._id),
    skillId: record.skillId,
    kind: record.kind,
    title: record.title,
    provider: record.provider,
    url: record.url,
    why: record.why ?? "",
    source: "model",
    createdAt: record.createdAt.toISOString(),
  });
}

export async function list(ownerId: string): Promise<Resource[]> {
  const records = await ResourceModel.model
    .find({ ownerId })
    .sort({ createdAt: 1 })
    .limit(1000)
    .lean<Stored[]>();
  return records.map(toResource);
}

export async function count(ownerId: string): Promise<number> {
  return ResourceModel.model.countDocuments({ ownerId });
}

export async function countForSkill(ownerId: string, skillId: string): Promise<number> {
  return ResourceModel.model.countDocuments({ ownerId, skillId });
}

/** Saves accepted suggestions for a skill; a link the skill already has is skipped. */
export async function addForSkill(
  ownerId: string,
  skillId: string,
  suggestions: readonly Suggestion[],
): Promise<Resource[]> {
  const existing = await ResourceModel.model
    .find({ ownerId, skillId })
    .select({ url: 1 })
    .lean<{ url: string }[]>();
  const seen = new Set(existing.map((entry) => entry.url.toLowerCase()));
  const fresh = suggestions.filter((suggestion) => {
    const key = suggestion.url.toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
  if (fresh.length === 0) {
    return [];
  }
  const now = new Date();
  const created = await ResourceModel.model.insertMany(
    fresh.map((suggestion) => ({
      ...suggestion,
      ownerId,
      skillId,
      source: "model" as const,
      createdAt: now,
    })),
  );
  return created.map((record) => toResource(record.toObject() as Stored));
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await ResourceModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/** Removes every resource of a deleted skill. */
export async function removeForSkill(ownerId: string, skillId: string): Promise<void> {
  await ResourceModel.model.deleteMany({ ownerId, skillId });
}
