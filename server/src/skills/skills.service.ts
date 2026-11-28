import {
  cleanAliases,
  filterSkills,
  nextSkillColor,
  SKILL_LIMITS,
  skillBulkDeleteSchema,
  skillBulkStatusSchema,
  skillInputSchema,
  skillKeys,
  type Skill,
  type SkillSource,
} from "@llmon/shared";
import { removeCitations } from "../briefs/briefs.repository.js";
import { ownedIds } from "../experience/experience.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import { touchProfile } from "../profile/profileState.repository.js";
import * as resources from "../resources/resources.repository.js";
import * as sessions from "../sessions/sessions.repository.js";
import * as repository from "./skills.repository.js";

/** The learner's skills by name. */
export async function list(account: Account): Promise<Skill[]> {
  return filterSkills(await repository.list(account.id), "all");
}

/**
 * Refuses a name or alias another skill of the learner already uses, naming that skill so
 * the client can offer to open it.
 */
export function assertUnique(
  skills: readonly Skill[],
  candidate: Pick<Skill, "name" | "aliases">,
  exceptId: string | null = null,
): void {
  const keys = new Set(skillKeys(candidate));
  const existing = skills.find(
    (skill) => skill.id !== exceptId && skillKeys(skill).some((key) => keys.has(key)),
  );
  if (existing) {
    throw new LlmonError(409, "duplicate", {
      existingId: existing.id,
      existingName: existing.name,
    });
  }
}

/**
 * A skill's fields from the request. `strategy` is left out when the request does not name it,
 * so an update keeps the stored strategic goal; `null` removes it.
 */
async function fieldsOf(account: Account, input: unknown) {
  const { strategy, color, ...fields } = skillInputSchema.parse(input);
  const owned = await ownedIds(account.id, fields.experienceIds);
  return {
    ...fields,
    aliases: cleanAliases(fields.name, fields.aliases),
    experienceIds: fields.experienceIds.filter((id) => owned.has(id)),
    ...(strategy === undefined ? {} : { strategy }),
    ...(color === undefined ? {} : { color }),
  };
}

export async function create(
  account: Account,
  input: unknown,
  sources: SkillSource[] = [{ kind: "manual" }],
): Promise<Skill> {
  const fields = await fieldsOf(account, input);
  const skills = await repository.list(account.id);
  if (skills.length >= SKILL_LIMITS.skills) {
    throw new LlmonError(409, "skill_limit");
  }
  assertUnique(skills, fields);
  let created: Skill;
  try {
    created = await repository.create(account.id, {
      ...fields,
      strategy: fields.strategy ?? null,
      color: fields.color ?? nextSkillColor(skills.map((entry) => entry.color)),
      sources,
    });
  } catch (error) {
    if (repository.isDuplicateKey(error)) {
      throw new LlmonError(409, "duplicate");
    }
    throw error;
  }
  await touchProfile(account.id);
  return created;
}

export async function update(account: Account, id: string, input: unknown): Promise<Skill> {
  const fields = await fieldsOf(account, input);
  const skills = await repository.list(account.id);
  if (!skills.some((skill) => skill.id === id)) {
    throw notFound();
  }
  assertUnique(skills, fields, id);
  let updated: Skill | null;
  try {
    updated = await repository.update(account.id, id, fields);
  } catch (error) {
    if (repository.isDuplicateKey(error)) {
      throw new LlmonError(409, "duplicate");
    }
    throw error;
  }
  if (!updated) {
    throw notFound();
  }
  await touchProfile(account.id);
  return updated;
}

/** The records that hang off a removed skill: brief citations, sessions and resources. */
async function removeDependents(account: Account, id: string): Promise<void> {
  await removeCitations(account.id, id);
  await sessions.removeForSkill(account.id, id);
  await resources.removeForSkill(account.id, id);
}

/**
 * Removes a skill with its sessions and resources; the experience entries it cited stay.
 */
export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  await removeDependents(account, id);
  await touchProfile(account.id);
  return { id };
}

/**
 * The selected ids, refused as a whole when one is not a skill of the learner, so a stale
 * or foreign selection changes nothing.
 */
async function selected(account: Account, ids: readonly string[]): Promise<string[]> {
  const owned = await repository.ownedIds(account.id, ids);
  if (ids.some((id) => !owned.has(id))) {
    throw notFound();
  }
  return [...ids];
}

/** Removes several skills, each with its sessions, resources and brief citations. */
export async function removeMany(account: Account, input: unknown): Promise<{ ids: string[] }> {
  const ids = await selected(account, skillBulkDeleteSchema.parse(input).ids);
  await repository.removeMany(account.id, ids);
  for (const id of ids) {
    await removeDependents(account, id);
  }
  await touchProfile(account.id);
  return { ids };
}

/** Sets the learning status of several skills; their other fields stay. */
export async function setStatus(account: Account, input: unknown): Promise<{ ids: string[] }> {
  const fields = skillBulkStatusSchema.parse(input);
  const ids = await selected(account, fields.ids);
  await repository.setStatus(account.id, ids, fields.status);
  await touchProfile(account.id);
  return { ids };
}
