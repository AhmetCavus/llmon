import {
  KNOWLEDGE_LIMITS,
  knowledgeFromSkillSchema,
  knowledgeKey,
  knowledgeLinksSchema,
  knowledgeSaveSchema,
  stateFromSkill,
  type KnowledgeItem,
  type Skill,
  type SkillHolding,
} from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import * as resources from "../resources/resources.repository.js";
import * as roles from "../roles/roles.repository.js";
import * as sessions from "../sessions/sessions.repository.js";
import * as docs from "../skills/docs.repository.js";
import * as skills from "../skills/skills.repository.js";
import * as skillService from "../skills/skills.service.js";
import * as repository from "./knowledge.repository.js";

/**
 * The learner's knowledge items, their links to skills and roles, and moving between skill
 * and knowledge. Every skill and role an item names must be the learner's own; a stale or
 * foreign id refuses the whole change before anything is written.
 */

const unique = (ids: readonly string[]) => [...new Set(ids)];

const duplicate = (item: Pick<KnowledgeItem, "id" | "name">) =>
  new LlmonError(409, "duplicate", { existingId: item.id, existingName: item.name });

/** The learner's items by name. */
export async function list(account: Account): Promise<KnowledgeItem[]> {
  return repository.list(account.id);
}

export async function create(account: Account, input: unknown): Promise<KnowledgeItem> {
  const fields = knowledgeSaveSchema.parse(input);
  const items = await repository.list(account.id);
  assertUnique(items, fields.name);
  assertRoom(items, 1);
  await checkLinks(account, fields.skillIds, fields.roleIds);
  return refuseDuplicate(() => repository.create(account.id, withUniqueLinks(fields)));
}

export async function update(account: Account, id: string, input: unknown): Promise<KnowledgeItem> {
  const items = await repository.list(account.id);
  if (!items.some((item) => item.id === id)) {
    throw notFound();
  }
  const fields = knowledgeSaveSchema.parse(input);
  assertUnique(items, fields.name, id);
  await checkLinks(account, fields.skillIds, fields.roleIds);
  const updated = await refuseDuplicate(() =>
    repository.update(account.id, id, withUniqueLinks(fields)),
  );
  if (!updated) {
    throw notFound();
  }
  return updated;
}

export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  return { id };
}

/**
 * Sets every item of one skill or role and answers with them. A new item whose name exists
 * links the existing one, so repeating a request changes nothing.
 */
export async function setLinks(account: Account, input: unknown): Promise<KnowledgeItem[]> {
  const { skillId, roleId, itemIds, create: added } = knowledgeLinksSchema.parse(input);
  await checkLinks(account, skillId ? [skillId] : [], roleId ? [roleId] : []);
  const items = await repository.list(account.id);
  const owned = new Set(items.map((item) => item.id));
  if (itemIds.some((id) => !owned.has(id))) {
    throw notFound();
  }
  const byKey = new Map(items.map((item) => [item.key, item.id]));
  const fresh = new Map(
    added
      .filter((item) => !byKey.has(knowledgeKey(item.name)))
      .map((item) => [knowledgeKey(item.name), item]),
  );
  assertRoom(items, fresh.size);
  for (const [key, item] of fresh) {
    const created = await refuseDuplicate(() =>
      repository.create(account.id, {
        ...item,
        state: "to_learn",
        note: "",
        skillIds: [],
        roleIds: [],
      }),
    );
    byKey.set(key, created.id);
  }
  const ids = unique([...itemIds, ...added.map((item) => byKey.get(knowledgeKey(item.name))!)]);
  const field = skillId ? "skillIds" : "roleIds";
  const linkedId = (skillId ?? roleId)!;
  await repository.setLinks(account.id, field, linkedId, ids);
  return (await repository.list(account.id)).filter((item) => item[field].includes(linkedId));
}

/**
 * Turns a skill into an item of the chosen skills and of the roles that required it. Refused
 * while the skill holds something its removal would delete. The item is stored before the
 * skill is removed: when the removal fails, repeating the request finishes the move.
 */
export async function fromSkill(account: Account, input: unknown): Promise<KnowledgeItem> {
  const { skillId, kind, skillIds } = knowledgeFromSkillSchema.parse(input);
  const skill = await skills.find(account.id, skillId);
  if (!skill) {
    throw notFound();
  }
  await checkLinks(account, skillIds, []);
  const holdings = await holdingsOf(account, skillId);
  if (holdings.length > 0) {
    throw new LlmonError(409, "skill_in_use", { holdings: holdings.join(",") });
  }
  const roleIds = (await roles.list(account.id))
    .filter((role) => role.requirements.some((requirement) => requirement.skillId === skillId))
    .map((role) => role.id);
  const item = await storeAsItem(account, skill, { kind, skillIds: unique(skillIds), roleIds });
  await skillService.remove(account, skillId);
  // An item of the same name may have been linked to the removed skill.
  return (await repository.find(account.id, item.id)) ?? item;
}

/** Links the item of the skill's name when there is one, else adds it. */
async function storeAsItem(
  account: Account,
  skill: Skill,
  target: Pick<KnowledgeItem, "kind" | "skillIds" | "roleIds">,
): Promise<KnowledgeItem> {
  const items = await repository.list(account.id);
  const existing = items.find((item) => item.key === knowledgeKey(skill.name));
  if (existing) {
    const linked = await repository.addLinks(
      account.id,
      existing.id,
      target.skillIds,
      target.roleIds,
    );
    if (!linked) {
      throw notFound();
    }
    return linked;
  }
  assertRoom(items, 1);
  return refuseDuplicate(() =>
    repository.create(account.id, {
      ...target,
      name: skill.name,
      state: stateFromSkill(skill.status),
      note: skill.outcome,
    }),
  );
}

/** What removing the skill would delete with it: learning time, kept resources, documentation. */
async function holdingsOf(account: Account, skillId: string): Promise<SkillHolding[]> {
  const counts: [SkillHolding, number][] = [
    ["sessions", await sessions.countForSkill(account.id, skillId)],
    ["resources", await resources.countForSkill(account.id, skillId)],
    ["docs", await docs.count(account.id, skillId)],
  ];
  return counts.filter(([, count]) => count > 0).map(([holding]) => holding);
}

/** Turns an item into a learning goal; refused when a skill already has its name. */
export async function toSkill(account: Account, id: string): Promise<Skill> {
  const item = await repository.find(account.id, id);
  if (!item) {
    throw notFound();
  }
  const skill = await skillService.create(account, {
    name: item.name,
    outcome: item.note,
    status: "learning",
  });
  await repository.remove(account.id, id);
  return skill;
}

function assertUnique(items: readonly KnowledgeItem[], name: string, exceptId?: string): void {
  const key = knowledgeKey(name);
  const existing = items.find((item) => item.key === key && item.id !== exceptId);
  if (existing) {
    throw duplicate(existing);
  }
}

function assertRoom(items: readonly KnowledgeItem[], added: number): void {
  if (added > 0 && items.length + added > KNOWLEDGE_LIMITS.items) {
    throw new LlmonError(409, "knowledge_limit");
  }
}

const withUniqueLinks = <T extends { skillIds: string[]; roleIds: string[] }>(fields: T): T => ({
  ...fields,
  skillIds: unique(fields.skillIds),
  roleIds: unique(fields.roleIds),
});

/** Two requests can add the same name at once; the unique index then refuses the second. */
async function refuseDuplicate<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (repository.isDuplicateKey(error)) {
      throw new LlmonError(409, "duplicate");
    }
    throw error;
  }
}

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
    throw notFound();
  }
}
