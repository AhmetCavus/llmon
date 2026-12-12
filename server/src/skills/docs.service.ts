import { DOC_LIMITS, skillDocSaveSchema, type SkillDoc } from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import * as repository from "./docs.repository.js";
import * as skills from "./skills.repository.js";

/**
 * The documentation of a learner's skill. The skill must be the learner's own; one of another
 * account reads as not found. The text is kept as entered, and links in it are never fetched.
 */

async function assertSkill(account: Account, skillId: string): Promise<void> {
  if (!(await skills.find(account.id, skillId))) {
    throw notFound();
  }
}

export async function list(account: Account, skillId: string): Promise<SkillDoc[]> {
  await assertSkill(account, skillId);
  return repository.list(account.id, skillId);
}

export async function create(account: Account, skillId: string, input: unknown): Promise<SkillDoc> {
  await assertSkill(account, skillId);
  const fields = skillDocSaveSchema.parse(input);
  if ((await repository.count(account.id, skillId)) >= DOC_LIMITS.perSkill) {
    throw new LlmonError(409, "skill_doc_limit");
  }
  if ((await repository.count(account.id)) >= DOC_LIMITS.docs) {
    throw new LlmonError(409, "doc_limit");
  }
  return repository.create(account.id, skillId, fields);
}

export async function update(
  account: Account,
  skillId: string,
  id: string,
  input: unknown,
): Promise<SkillDoc> {
  const updated = await repository.update(account.id, skillId, id, skillDocSaveSchema.parse(input));
  if (!updated) {
    throw notFound();
  }
  return updated;
}

export async function remove(
  account: Account,
  skillId: string,
  id: string,
): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, skillId, id))) {
    throw notFound();
  }
  return { id };
}
