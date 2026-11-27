import {
  cleanAliases,
  filterSkills,
  SKILL_LIMITS,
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

async function fieldsOf(account: Account, input: unknown) {
  const fields = skillInputSchema.parse(input);
  const owned = await ownedIds(account.id, fields.experienceIds);
  return {
    ...fields,
    aliases: cleanAliases(fields.name, fields.aliases),
    experienceIds: fields.experienceIds.filter((id) => owned.has(id)),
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
    created = await repository.create(account.id, { ...fields, sources });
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

/**
 * Removes a skill with its sessions and resources; the experience entries it cited stay.
 */
export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  await removeCitations(account.id, id);
  await sessions.removeForSkill(account.id, id);
  await resources.removeForSkill(account.id, id);
  await touchProfile(account.id);
  return { id };
}
