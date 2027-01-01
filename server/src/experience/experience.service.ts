import {
  EXPERIENCE_LIMITS,
  experienceInputSchema,
  sortExperience,
  type Experience,
} from "@llmon/shared";
import { removeCitations } from "../briefs/briefs.repository.js";
import { unlinkExperience } from "../cards/cards.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import { touchProfile } from "../profile/profileState.repository.js";
import { list as listSkills, removeExperience } from "../skills/skills.repository.js";
import * as repository from "./experience.repository.js";

/** The learner's experience entries, newest first. */
export async function list(account: Account): Promise<Experience[]> {
  return sortExperience(await repository.list(account.id));
}

async function linkedSkills(ownerId: string, names: string[]) {
  if (!names.length) return [];
  const references = repository.skillReferences(await listSkills(ownerId));
  return references(names);
}

export async function create(account: Account, input: unknown): Promise<Experience> {
  const fields = experienceInputSchema.parse(input);
  if ((await repository.count(account.id)) >= EXPERIENCE_LIMITS.entries) {
    throw new LlmonError(409, "experience_limit");
  }
  const created = await repository.create(account.id, {
    ...fields,
    skills: await linkedSkills(account.id, fields.skills),
    source: "manual",
  });
  await touchProfile(account.id);
  return created;
}

export async function update(account: Account, id: string, input: unknown): Promise<Experience> {
  const fields = experienceInputSchema.parse(input);
  const updated = await repository.update(account.id, id, {
    ...fields,
    skills: await linkedSkills(account.id, fields.skills),
  });
  if (!updated) {
    throw notFound();
  }
  await touchProfile(account.id);
  return updated;
}

/**
 * Deletes an entry and removes it from the evidence of every skill and brief result that
 * cited it; learning cards stay without the link. Skills keep their level and status.
 */
export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  await Promise.all([
    removeExperience(account.id, id),
    removeCitations(account.id, id),
    unlinkExperience(account.id, id),
  ]);
  await touchProfile(account.id);
  return { id };
}
