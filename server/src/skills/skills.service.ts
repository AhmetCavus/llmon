import { randomBytes } from "node:crypto";
import {
  cleanAliases,
  dateOf,
  filterSkills,
  isPlausibleToday,
  nextMilestones,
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
import { ownedIds, unlinkSkill } from "../experience/experience.repository.js";
import * as knowledge from "../knowledge/knowledge.repository.js";
import * as cards from "../cards/cards.repository.js";
import * as questions from "../questions/questions.repository.js";
import * as materials from "../materials/materials.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import { touchProfile } from "../profile/profileState.repository.js";
import * as resources from "../resources/resources.repository.js";
import * as roles from "../roles/roles.repository.js";
import * as sessions from "../sessions/sessions.repository.js";
import * as docs from "./docs.repository.js";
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

/** A new milestone's id. */
const newMilestoneId = () => randomBytes(8).toString("hex");

/** The learner's local date from the request, or the server's when it is missing or implausible. */
function todayOf(today: string | undefined): string {
  const now = new Date();
  return today && isPlausibleToday(today, now) ? today : dateOf(now);
}

/**
 * A skill's fields from the request. `strategy` and `milestones` are left out when the request
 * does not name them, so an update keeps the stored ones; a `null` strategy removes it.
 * Milestones keep their identity and done date by id (`nextMilestones`).
 */
async function fieldsOf(account: Account, input: unknown, stored: Skill | null = null) {
  const { strategy, color, milestones, today, ...fields } = skillInputSchema.parse(input);
  const owned = await ownedIds(account.id, fields.experienceIds);
  return {
    ...fields,
    aliases: cleanAliases(fields.name, fields.aliases),
    experienceIds: fields.experienceIds.filter((id) => owned.has(id)),
    ...(strategy === undefined ? {} : { strategy }),
    ...(color === undefined ? {} : { color }),
    ...(milestones === undefined
      ? {}
      : {
          milestones: nextMilestones(
            stored?.milestones ?? [],
            milestones,
            todayOf(today),
            newMilestoneId,
          ),
        }),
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
      milestones: fields.milestones ?? [],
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
  const skills = await repository.list(account.id);
  const stored = skills.find((skill) => skill.id === id);
  if (!stored) {
    throw notFound();
  }
  const fields = await fieldsOf(account, input, stored);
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
 * The records that hang off a removed skill: brief citations, sessions, resources and
 * documentation;
 * roles keep the requirement, unlinked, and materials, cards, questions and knowledge items stay
 * without the link.
 */
async function removeDependents(account: Account, id: string): Promise<void> {
  await removeCitations(account.id, id);
  await unlinkSkill(account.id, id);
  await roles.unlinkSkill(account.id, id);
  const removedSessions = await sessions.removeForSkill(account.id, id);
  await materials.unlinkSessions(account.id, removedSessions);
  await materials.unlinkSkill(account.id, id);
  await cards.unlinkSessions(account.id, removedSessions);
  await cards.unlinkSkill(account.id, id);
  await questions.unlinkSkill(account.id, id);
  await knowledge.unlinkSkill(account.id, id);
  await resources.removeForSkill(account.id, id);
  await docs.removeForSkill(account.id, id);
}

/**
 * Removes a skill with its sessions, resources and documentation; the experience entries it cited stay.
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

/** Removes several skills, each with its sessions, resources, documentation and brief citations. */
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
