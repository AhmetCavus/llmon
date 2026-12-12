import {
  identifier,
  MATERIAL_LIMITS,
  materialAssignSchema,
  materialSaveSchema,
  mergeTags,
  type Material,
} from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import * as roles from "../roles/roles.repository.js";
import * as sessions from "../sessions/sessions.repository.js";
import * as skills from "../skills/skills.repository.js";
import * as repository from "./materials.repository.js";
import * as pages from "./pages.repository.js";

/**
 * The learner's materials. Every session, skill and role a material names must be the
 * learner's own; a stale or foreign id refuses the whole change. Materials are never sent to
 * a model or the assistant.
 */

const invalidInput = () => new LlmonError(400, "invalid_input");

/** All materials, or those of one session (`sessionId` from the query), newest first. */
export async function list(account: Account, sessionId: unknown): Promise<Material[]> {
  const materials =
    sessionId === undefined
      ? await repository.list(account.id)
      : await repository.list(account.id, identifier.parse(sessionId));
  return withDetails(account, materials);
}

/** Adds each material's pages and the title and date of the session it was made in. */
async function withDetails(account: Account, materials: Material[]): Promise<Material[]> {
  const ids = [...new Set(materials.flatMap((material) => material.sessionId ?? []))];
  const found = await sessions.summaries(account.id, ids);
  const pagesOf = await pages.listFor(
    account.id,
    materials.map((material) => material.id),
  );
  return materials.map((material) => ({
    ...material,
    pages: pagesOf.get(material.id) ?? [],
    session: material.sessionId ? (found.get(material.sessionId) ?? null) : null,
  }));
}

const withDetail = async (account: Account, material: Material) =>
  (await withDetails(account, [material]))[0]!;

export async function create(account: Account, input: unknown): Promise<Material> {
  const fields = materialSaveSchema.parse(input);
  if ((await repository.count(account.id)) >= MATERIAL_LIMITS.materials) {
    throw new LlmonError(409, "material_limit");
  }
  const hasForeignSession =
    fields.sessionId !== null && !(await sessions.find(account.id, fields.sessionId));
  if (hasForeignSession) {
    throw invalidInput();
  }
  await checkLinks(account, fields.skillIds, fields.roleIds);
  const created = await repository.create(account.id, {
    kind: fields.kind,
    label: fields.label,
    text: fields.text,
    tags: mergeTags(fields.tags, await repository.tags(account.id)),
    sessionId: fields.sessionId,
    skillIds: unique(fields.skillIds),
    roleIds: unique(fields.roleIds),
  });
  return withDetail(account, created);
}

/** Changes a material; the session it was made in stays. */
export async function update(account: Account, id: string, input: unknown): Promise<Material> {
  const stored = await repository.find(account.id, id);
  if (!stored) {
    throw notFound();
  }
  const fields = materialSaveSchema.parse(input);
  await checkLinks(account, fields.skillIds, fields.roleIds);
  const updated = await repository.update(account.id, id, {
    kind: fields.kind,
    label: fields.label,
    text: fields.text,
    tags: mergeTags(fields.tags, await repository.tags(account.id)),
    skillIds: unique(fields.skillIds),
    roleIds: unique(fields.roleIds),
  });
  if (!updated) {
    throw notFound();
  }
  return withDetail(account, updated);
}

export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  await pages.removeFor(account.id, id);
  return { id };
}

/** Adds skills and roles to several materials at once, as when a focus is finished. */
export async function assign(account: Account, input: unknown): Promise<{ ids: string[] }> {
  const fields = materialAssignSchema.parse(input);
  const ids = unique(fields.ids);
  const owned = await repository.ownedIds(account.id, ids);
  if (ids.some((id) => !owned.has(id))) {
    throw notFound();
  }
  await checkLinks(account, fields.skillIds, fields.roleIds);
  await repository.assign(account.id, ids, unique(fields.skillIds), unique(fields.roleIds));
  return { ids };
}

const unique = (ids: readonly string[]) => [...new Set(ids)];

async function checkLinks(
  account: Account,
  skillIds: readonly string[],
  roleIds: readonly string[],
): Promise<void> {
  const ownSkills = skillIds.length ? await skills.ownedIds(account.id, skillIds) : new Set();
  const ownRoles = roleIds.length
    ? new Set((await roles.list(account.id)).map((role) => role.id))
    : new Set();
  const hasForeignLink =
    skillIds.some((id) => !ownSkills.has(id)) || roleIds.some((id) => !ownRoles.has(id));
  if (hasForeignLink) {
    throw invalidInput();
  }
}
