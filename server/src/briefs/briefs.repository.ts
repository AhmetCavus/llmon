import {
  briefSchema,
  decisionSchema,
  matchResultSchema,
  requirementSchema,
  withoutMissingCites,
  type Brief,
  type Decision,
  type MatchResult,
} from "@llmon/shared";
import { z } from "zod";
import BriefModel, { type BriefRecord } from "../models/brief.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = BriefRecord & { _id: unknown };
export type BriefFields = Partial<
  Pick<BriefRecord, "title" | "url" | "description"> & {
    extraction: Brief["extraction"];
    matching: Brief["matching"];
    decisions: Brief["decisions"];
  }
>;

/** Stored parts that no longer match the contract are dropped, not reported as errors. */
const extractionOf = (value: unknown): Brief["extraction"] => {
  const parsed = z
    .object({
      fingerprint: z.string(),
      at: z.date(),
      requirements: z.array(z.unknown()),
    })
    .safeParse(value);
  if (!parsed.success) {
    return null;
  }
  return {
    fingerprint: parsed.data.fingerprint,
    at: parsed.data.at.toISOString(),
    requirements: parsed.data.requirements.flatMap((entry) => {
      const requirement = requirementSchema.safeParse(entry);
      return requirement.success ? [requirement.data] : [];
    }),
  };
};

const recordOf = <T>(value: unknown, schema: z.ZodType<T>): Record<string, T> =>
  Object.fromEntries(
    Object.entries(value && typeof value === "object" ? value : {}).flatMap(([key, entry]) => {
      const parsed = schema.safeParse(entry);
      return parsed.success ? [[key, parsed.data]] : [];
    }),
  );

const matchingOf = (value: unknown): Brief["matching"] => {
  const parsed = z
    .object({ at: z.date(), profileChangedAt: z.date().nullable(), results: z.unknown() })
    .safeParse(value);
  if (!parsed.success) {
    return null;
  }
  return {
    at: parsed.data.at.toISOString(),
    profileChangedAt: parsed.data.profileChangedAt?.toISOString() ?? null,
    results: recordOf<MatchResult>(parsed.data.results, matchResultSchema),
  };
};

const decisionStored = z.object({
  kind: z.enum(["confirm", "learn", "skip"]),
  skillId: z.string().nullable(),
  at: z.date(),
});

function toBrief(record: Stored): Brief {
  const decisions: Record<string, Decision> = {};
  for (const [key, entry] of Object.entries(
    record.decisions && typeof record.decisions === "object" ? record.decisions : {},
  )) {
    const parsed = decisionStored.safeParse(entry);
    if (parsed.success) {
      const decision = decisionSchema.safeParse({
        ...parsed.data,
        at: parsed.data.at.toISOString(),
      });
      if (decision.success) {
        decisions[key] = decision.data;
      }
    }
  }
  return briefSchema.parse({
    id: String(record._id),
    title: record.title,
    url: record.url ?? "",
    description: record.description,
    extraction: extractionOf(record.extraction),
    matching: matchingOf(record.matching),
    decisions,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/** Dates are stored as dates, so the contract's ISO strings are converted back. */
function toStored(fields: BriefFields): Record<string, unknown> {
  const stored: Record<string, unknown> = { ...fields };
  if (fields.extraction) {
    stored.extraction = { ...fields.extraction, at: new Date(fields.extraction.at) };
  }
  if (fields.matching) {
    stored.matching = {
      ...fields.matching,
      at: new Date(fields.matching.at),
      profileChangedAt: fields.matching.profileChangedAt
        ? new Date(fields.matching.profileChangedAt)
        : null,
    };
  }
  if (fields.decisions) {
    stored.decisions = Object.fromEntries(
      Object.entries(fields.decisions).map(([key, decision]) => [
        key,
        { ...decision, at: new Date(decision.at) },
      ]),
    );
  }
  return stored;
}

export async function list(ownerId: string): Promise<Brief[]> {
  const records = await BriefModel.model
    .find({ ownerId })
    .sort({ updatedAt: -1 })
    .limit(500)
    .lean<Stored[]>();
  return records.map(toBrief);
}

export async function count(ownerId: string): Promise<number> {
  return BriefModel.model.countDocuments({ ownerId });
}

export async function find(ownerId: string, id: string): Promise<Brief | null> {
  const record = await BriefModel.model.findOne(ownedRecord(ownerId, id)).lean<Stored | null>();
  return record ? toBrief(record) : null;
}

export async function create(
  ownerId: string,
  fields: Pick<BriefRecord, "title" | "url" | "description">,
): Promise<Brief> {
  const now = new Date();
  const created = await BriefModel.model.create({
    ...fields,
    extraction: null,
    matching: null,
    decisions: {},
    ownerId,
    createdAt: now,
    updatedAt: now,
  });
  return toBrief(created.toObject() as Stored);
}

export async function update(
  ownerId: string,
  id: string,
  fields: BriefFields,
): Promise<Brief | null> {
  const record = await BriefModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { ...toStored(fields), updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toBrief(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await BriefModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/**
 * Removes a deleted experience entry or skill from every brief result that cited it. A
 * supporting result left without evidence becomes unknown (rule 2).
 */
export async function removeCitations(ownerId: string, id: string): Promise<void> {
  for (const brief of await list(ownerId)) {
    if (!brief.matching) {
      continue;
    }
    const cited = Object.values(brief.matching.results).some((result) =>
      result.cites.some((cite) => cite.id === id),
    );
    if (!cited) {
      continue;
    }
    const results = Object.fromEntries(
      Object.entries(brief.matching.results).map(([key, result]) => {
        const remaining = new Set(
          result.cites.map((cite) => cite.id).filter((cite) => cite !== id),
        );
        return [key, withoutMissingCites(result, remaining)];
      }),
    );
    await BriefModel.model.updateOne(ownedRecord(ownerId, brief.id), {
      $set: { "matching.results": results },
    });
  }
}
