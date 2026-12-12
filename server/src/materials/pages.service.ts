import { MATERIAL_LIMITS, materialPageSaveSchema, type MaterialPage } from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import * as materials from "./materials.repository.js";
import * as repository from "./pages.repository.js";

/**
 * The pages of the learner's notes. The browser sends each as a JPEG it made itself; the
 * server keeps only that. Pages are never sent to a model or the assistant.
 */

const JPEG_START = Buffer.from([0xff, 0xd8, 0xff]);

async function requireMaterial(account: Account, materialId: string): Promise<void> {
  if (!(await materials.find(account.id, materialId))) {
    throw notFound();
  }
}

export async function add(
  account: Account,
  materialId: string,
  input: unknown,
): Promise<MaterialPage> {
  const { data, width, height } = materialPageSaveSchema.parse(input);
  await requireMaterial(account, materialId);
  const picture = Buffer.from(data, "base64");
  const isJpeg = picture.subarray(0, JPEG_START.length).equals(JPEG_START);
  if (!isJpeg || picture.length > MATERIAL_LIMITS.pageBytes) {
    throw new LlmonError(400, "invalid_input");
  }
  if ((await repository.count(account.id, materialId)) >= MATERIAL_LIMITS.pages) {
    throw new LlmonError(409, "page_limit");
  }
  const stored = await repository.storedBytes(account.id);
  if (stored + picture.length > MATERIAL_LIMITS.storedBytes) {
    throw new LlmonError(409, "page_storage_limit");
  }
  return repository.create(account.id, materialId, { data: picture, width, height });
}

export async function image(
  account: Account,
  materialId: string,
  id: string,
): Promise<{ id: string; data: string }> {
  const data = await repository.image(account.id, materialId, id);
  if (data === null) {
    throw notFound();
  }
  return { id, data };
}

export async function remove(
  account: Account,
  materialId: string,
  id: string,
): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, materialId, id))) {
    throw notFound();
  }
  return { id };
}
