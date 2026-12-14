import {
  findSkill,
  nextSkillColor,
  reaches,
  requirementId,
  ROLE_LIMITS,
  roleSaveSchema,
  SKILL_LIMITS,
  skillKey,
  type RoleRequirement,
  type RoleTarget,
  type RoleSaved,
  type Skill,
  type SkillRole,
} from "@llmon/shared";
import * as knowledge from "../knowledge/knowledge.repository.js";
import * as materials from "../materials/materials.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import { touchProfile } from "../profile/profileState.repository.js";
import * as skills from "../skills/skills.repository.js";
import * as repository from "./roles.repository.js";

/**
 * The learner's roles. Saving a role applies the review's choice for each requirement: link
 * one of the learner's skills, add a new learning goal, keep it unlinked, or leave it out.
 * Nothing a model drafted is stored before this.
 */

/** The learner's roles by name. */
export async function list(account: Account): Promise<SkillRole[]> {
  return (await repository.list(account.id)).sort((a, b) =>
    a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );
}

export async function view(account: Account, id: string): Promise<SkillRole> {
  const role = await repository.find(account.id, id);
  if (!role) {
    throw notFound();
  }
  return role;
}

export async function create(account: Account, input: unknown): Promise<RoleSaved> {
  return save(account, null, input);
}

export async function update(account: Account, id: string, input: unknown): Promise<RoleSaved> {
  const stored = await repository.find(account.id, id);
  if (!stored) {
    throw notFound();
  }
  return save(account, stored, input);
}

/** Removes a role; the skills it linked or added and the materials and knowledge assigned to it stay. */
export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  await materials.unlinkRole(account.id, id);
  await knowledge.unlinkRole(account.id, id);
  return { id };
}

const duplicate = (role: Pick<SkillRole, "id" | "name">) =>
  new LlmonError(409, "duplicate", { existingId: role.id, existingName: role.name });

async function save(
  account: Account,
  stored: SkillRole | null,
  input: unknown,
): Promise<RoleSaved> {
  const fields = roleSaveSchema.parse(input);
  const roles = await repository.list(account.id);
  const key = skillKey(fields.name);
  const same = roles.find((role) => role.key === key && role.id !== stored?.id);
  if (same) {
    throw duplicate(same);
  }
  if (!stored && roles.length >= ROLE_LIMITS.roles) {
    throw new LlmonError(409, "role_limit");
  }

  // Linked skills must all be the learner's own; a stale or foreign id changes nothing.
  const profile = await skills.list(account.id);
  const byId = new Map(profile.map((skill) => [skill.id, skill]));
  const chosen = fields.requirements.filter((requirement) => requirement.choice !== "skip");
  if (
    chosen.some(
      (requirement) => requirement.choice === "link" && !byId.has(requirement.skillId ?? ""),
    )
  ) {
    throw notFound();
  }

  // One requirement per id, in the order of the review; the first one wins.
  const seen = new Set<string>();
  const kept = chosen.flatMap((requirement) => {
    const id = requirementId(requirement.category, requirement.skill);
    if (seen.has(id)) {
      return [];
    }
    seen.add(id);
    return [{ ...requirement, id }];
  });

  // A new learning goal whose name the learner already has becomes a link to that skill.
  const newNames = new Map<string, string>();
  for (const requirement of kept) {
    if (requirement.choice === "new" && !findSkill(profile, requirement.skill)) {
      newNames.set(skillKey(requirement.skill), requirement.skill);
    }
  }
  if (profile.length + newNames.size > SKILL_LIMITS.skills) {
    throw new LlmonError(409, "skill_limit");
  }

  const roleId = stored?.id ?? repository.newId();
  const added: Skill[] = [];
  const colors = profile.map((skill) => skill.color);
  for (const requirement of kept) {
    if (requirement.choice !== "new" || findSkill([...profile, ...added], requirement.skill)) {
      continue;
    }
    const color = nextSkillColor(colors);
    colors.push(color);
    let skill: Skill;
    try {
      skill = await skills.create(account.id, {
        name: requirement.skill,
        aliases: [],
        level: "unassessed",
        target: requirement.target,
        status: "learning",
        outcome: "",
        evidenceNote: "",
        experienceIds: [],
        strategy: null,
        milestones: [],
        color,
        sources: [{ kind: "role", roleId, requirementId: requirement.id }],
      });
    } catch (error) {
      if (skills.isDuplicateKey(error)) {
        throw new LlmonError(409, "duplicate");
      }
      throw error;
    }
    added.push(skill);
  }

  const known = [...profile, ...added];
  const requirements: RoleRequirement[] = kept.map((requirement) => {
    const skillId =
      requirement.choice === "link"
        ? requirement.skillId
        : requirement.choice === "new"
          ? (findSkill(known, requirement.skill)?.id ?? null)
          : null;
    return {
      id: requirement.id,
      skill: requirement.skill,
      text: requirement.text || requirement.skill,
      category: requirement.category,
      mandatory: requirement.mandatory,
      target: requirement.target,
      origin: requirement.origin,
      sources: requirement.sources,
      skillId,
    };
  });

  // Raising a skill's target is the learner's choice, and only ever upward. Several accepted
  // raises for one skill give it the highest of their targets.
  const raises = new Map<string, RoleTarget>();
  for (const [index, requirement] of kept.entries()) {
    const skillId = requirements[index]!.skillId;
    const skill = skillId ? byId.get(skillId) : undefined;
    const needsNoRaise =
      !requirement.raiseTarget || !skill || reaches(skill.target, requirement.target);
    if (needsNoRaise) {
      continue;
    }
    const highestSoFar = raises.get(skill.id);
    const isHigherRaise = !highestSoFar || !reaches(highestSoFar, requirement.target);
    if (isHigherRaise) {
      raises.set(skill.id, requirement.target);
    }
  }
  for (const [skillId, target] of raises) {
    await skills.update(account.id, skillId, { target });
  }
  const raised = [...raises.keys()];

  const roleFields = {
    name: fields.name,
    relation: fields.relation,
    description: fields.description,
    requirements,
  };
  let role: SkillRole | null;
  try {
    role = stored
      ? await repository.update(account.id, stored.id, roleFields)
      : await repository.create(account.id, roleFields, roleId);
  } catch (error) {
    if (repository.isDuplicateKey(error)) {
      throw new LlmonError(409, "duplicate");
    }
    throw error;
  }
  if (!role) {
    throw notFound();
  }

  // Skills added for a requirement follow it when an edit changed its id.
  if (stored) {
    const before = new Set(stored.requirements.map((requirement) => requirement.id));
    for (const requirement of kept) {
      if (
        requirement.replaces &&
        requirement.replaces !== requirement.id &&
        before.has(requirement.replaces)
      ) {
        await skills.renameRoleSource(account.id, role.id, requirement.replaces, requirement.id);
      }
    }
  }

  if (added.length > 0 || raised.length > 0) {
    await touchProfile(account.id);
  }
  return { role, addedSkillIds: added.map((skill) => skill.id), raisedSkillIds: raised };
}
