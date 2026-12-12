import type { MaterialPage } from "@llmon/shared";
import MaterialPageModel, { type MaterialPageRecord } from "../models/materialPage.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = MaterialPageRecord & { _id: unknown };
type Summary = Pick<Stored, "_id" | "materialId" | "width" | "height">;

const SUMMARY = { materialId: 1, width: 1, height: 1 } as const;

const toPage = ({ _id, width, height }: Summary): MaterialPage => ({
  id: String(_id),
  width,
  height,
});

/** Pages are read by note, in the order they were added (ids grow with time). */
export async function ensureIndexes(): Promise<void> {
  await MaterialPageModel.model.collection.createIndex(
    { ownerId: 1, materialId: 1 },
    { name: "owner_material_page" },
  );
}

/** The pages of the given notes without their pictures, by note. */
export async function listFor(
  ownerId: string,
  materialIds: readonly string[],
): Promise<Map<string, MaterialPage[]>> {
  const pages = new Map<string, MaterialPage[]>();
  if (materialIds.length === 0) {
    return pages;
  }
  const records = await MaterialPageModel.model
    .find({ ownerId, materialId: { $in: [...materialIds] } }, SUMMARY)
    .sort({ _id: 1 })
    .lean<Summary[]>();
  for (const record of records) {
    pages.set(record.materialId, [...(pages.get(record.materialId) ?? []), toPage(record)]);
  }
  return pages;
}

export async function count(ownerId: string, materialId: string): Promise<number> {
  return MaterialPageModel.model.countDocuments({ ownerId, materialId });
}

/** The size of all the learner's pages in bytes. */
export async function storedBytes(ownerId: string): Promise<number> {
  const [total] = await MaterialPageModel.model.aggregate<{ size: number }>([
    { $match: { ownerId } },
    { $group: { _id: null, size: { $sum: "$size" } } },
  ]);
  return total?.size ?? 0;
}

export async function create(
  ownerId: string,
  materialId: string,
  page: { data: Buffer; width: number; height: number },
): Promise<MaterialPage> {
  const created = await MaterialPageModel.model.create({
    ...page,
    ownerId,
    materialId,
    size: page.data.length,
    createdAt: new Date(),
  });
  return toPage(created.toObject() as Stored);
}

/** A page's picture as base64, or null when the learner's note has no such page. */
export async function image(
  ownerId: string,
  materialId: string,
  id: string,
): Promise<string | null> {
  const record = await MaterialPageModel.model
    .findOne({ ...ownedRecord(ownerId, id), materialId }, { data: 1 })
    .lean<{ data: { toString(encoding: "base64"): string } } | null>();
  return record ? record.data.toString("base64") : null;
}

export async function remove(ownerId: string, materialId: string, id: string): Promise<boolean> {
  const result = await MaterialPageModel.model.deleteOne({
    ...ownedRecord(ownerId, id),
    materialId,
  });
  return result.deletedCount > 0;
}

/** Removes every page of a deleted note. */
export async function removeFor(ownerId: string, materialId: string): Promise<void> {
  await MaterialPageModel.model.deleteMany({ ownerId, materialId });
}
