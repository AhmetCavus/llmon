import { z } from "zod";
import {
  REQUIREMENT_CATEGORIES,
  requirementId,
  type Requirement,
  type RequirementCategory,
} from "./briefs.js";
import { identifier, isoTimestamp } from "./contracts.js";
import { JOB_ERRORS, JOB_STATES } from "./model.js";
import { findSkill, SKILL_LEVELS, type Skill, type SkillLevel } from "./skills.js";

/**
 * Roles: the roles a learner holds or aims for, as groups of skill requirements. A role holds
 * no levels of its own; how well the learner covers it is worked out from their skills here,
 * so it is the same in the browser, on the server and in tests.
 */

export const ROLE_LIMITS = {
  roles: 50,
  name: 80,
  description: 300,
  requirements: 40,
  requirementSkill: 60,
  requirementText: 300,
  /** Requirements a draft may propose. */
  draft: 15,
  texts: 5,
  text: 12_000,
  minText: 20,
  briefs: 5,
  seniority: 40,
  focus: 300,
} as const;

/**
 * How the learner relates to a role, in the order the Skills page groups them. The list may
 * grow (a past role, for example), so code reads it instead of assuming two values.
 */
export const ROLE_RELATIONS = ["current", "target"] as const;
export type RoleRelation = (typeof ROLE_RELATIONS)[number];
export const DEFAULT_ROLE_RELATION: RoleRelation = "current";

/** Where a requirement came from: the learner, the model's knowledge, a pasted text or a brief. */
export const ROLE_ORIGINS = ["manual", "knowledge", "text", "brief"] as const;
export type RoleOrigin = (typeof ROLE_ORIGINS)[number];

/** The levels a requirement can ask for: every skill level except "unassessed". */
export const ROLE_TARGETS = [
  "new",
  "exploring",
  "practising",
  "independent",
  "advanced",
] as const satisfies readonly Exclude<SkillLevel, "unassessed">[];
export type RoleTarget = (typeof ROLE_TARGETS)[number];

/** The target a requirement gets when nothing better is known. */
export function defaultTarget(mandatory: boolean): RoleTarget {
  return mandatory ? "independent" : "practising";
}

const requirementIdSchema = z.string().regex(/^[a-f0-9]{16}$/, "invalid_id");

export const roleRequirementSchema = z.object({
  /** `requirementId(category, skill)`, as for briefs. */
  id: requirementIdSchema,
  skill: z.string(),
  text: z.string(),
  category: z.enum(REQUIREMENT_CATEGORIES),
  mandatory: z.boolean(),
  target: z.enum(ROLE_TARGETS),
  origin: z.enum(ROLE_ORIGINS),
  /** How many sources of a draft named it; 0 for manual or knowledge requirements. */
  sources: z.number().int().min(0),
  skillId: identifier.nullable(),
});
export type RoleRequirement = z.infer<typeof roleRequirementSchema>;

export const skillRoleSchema = z.object({
  id: identifier,
  name: z.string(),
  key: z.string(),
  relation: z.enum(ROLE_RELATIONS),
  description: z.string(),
  requirements: z.array(roleRequirementSchema),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type SkillRole = z.infer<typeof skillRoleSchema>;

/**
 * What to do with one requirement when a role is saved: link it to one of the learner's
 * skills, add a new learning goal for it, keep it without a skill, or leave it out.
 */
export const REQUIREMENT_CHOICES = ["link", "new", "unlinked", "skip"] as const;
export type RequirementChoice = (typeof REQUIREMENT_CHOICES)[number];

export const roleRequirementInputSchema = z
  .object({
    /** The stored requirement this one replaces after an edit that changed its id. */
    replaces: requirementIdSchema.optional(),
    skill: z.string().trim().min(1, "required").max(ROLE_LIMITS.requirementSkill, "too_long"),
    text: z.string().trim().max(ROLE_LIMITS.requirementText, "too_long").default(""),
    category: z.enum(REQUIREMENT_CATEGORIES).default("technical"),
    mandatory: z.boolean().default(true),
    target: z.enum(ROLE_TARGETS).default("independent"),
    origin: z.enum(ROLE_ORIGINS).default("manual"),
    sources: z
      .number()
      .int()
      .min(0)
      .max(ROLE_LIMITS.texts + ROLE_LIMITS.briefs)
      .default(0),
    choice: z.enum(REQUIREMENT_CHOICES).default("unlinked"),
    skillId: identifier.nullable().default(null),
    /** Raise the linked skill's target to this requirement's target when it is lower. */
    raiseTarget: z.boolean().default(false),
  })
  .refine((input) => input.choice !== "link" || input.skillId !== null, {
    message: "required",
    path: ["skillId"],
  });
export type RoleRequirementInput = z.input<typeof roleRequirementInputSchema>;

export const roleSaveSchema = z.object({
  name: z.string().trim().min(1, "required").max(ROLE_LIMITS.name, "too_long"),
  relation: z.enum(ROLE_RELATIONS).default(DEFAULT_ROLE_RELATION),
  description: z.string().trim().max(ROLE_LIMITS.description, "too_long").default(""),
  requirements: z
    .array(roleRequirementInputSchema)
    .max(ROLE_LIMITS.requirements, "too_many")
    .default([]),
});
export type RoleSave = z.input<typeof roleSaveSchema>;

/** The result of saving a role: the role and the skills it added or changed. */
export const roleSavedSchema = z.object({
  role: skillRoleSchema,
  addedSkillIds: z.array(identifier),
  raisedSkillIds: z.array(identifier),
});
export type RoleSaved = z.infer<typeof roleSavedSchema>;

// ---------------------------------------------------------------------------------------
// Drafts: suggested requirements, held only in the background task's result.

const pastedText = z
  .string()
  .transform((value) => value.replace(/\r\n?/g, "\n").trim())
  .pipe(z.string().min(ROLE_LIMITS.minText, "too_short").max(ROLE_LIMITS.text, "too_long"));

export const roleDraftRequestSchema = z.object({
  name: z.string().trim().min(1, "required").max(ROLE_LIMITS.name, "too_long"),
  seniority: z.string().trim().max(ROLE_LIMITS.seniority, "too_long").default(""),
  focus: z.string().trim().max(ROLE_LIMITS.focus, "too_long").default(""),
  texts: z.array(pastedText).max(ROLE_LIMITS.texts, "too_many").default([]),
  briefIds: z
    .array(identifier)
    .max(ROLE_LIMITS.briefs, "too_many")
    .default([])
    .transform((ids) => [...new Set(ids)]),
});
export type RoleDraftRequest = z.input<typeof roleDraftRequestSchema>;

export const draftRequirementSchema = roleRequirementSchema.extend({
  /** The link is the model's proposal, which the learner must confirm. */
  suggested: z.boolean(),
});
export type DraftRequirement = z.infer<typeof draftRequirementSchema>;

export const roleDraftSchema = z.object({
  requirements: z.array(draftRequirementSchema),
  /** How many texts and briefs the draft was made from; 0 for the model's knowledge. */
  sourceCount: z.number().int().min(0),
});
export type RoleDraft = z.infer<typeof roleDraftSchema>;

export const roleJobSchema = z.object({
  id: z.string(),
  state: z.enum(JOB_STATES),
  position: z.number().int().min(0),
  /** 1 gathers requirements, 2 merges them, 3 links them to the learner's skills. */
  step: z.number().int().min(0),
  steps: z.number().int().min(1),
  startedAt: z.string().datetime(),
  draft: roleDraftSchema.nullable(),
  error: z.enum(JOB_ERRORS).nullable(),
});
export type RoleJob = z.infer<typeof roleJobSchema>;

// ---------------------------------------------------------------------------------------
// Rules

const levelRank = (level: SkillLevel) => SKILL_LEVELS.indexOf(level);

/** Whether a level reaches a target. */
export function reaches(level: SkillLevel, target: SkillLevel): boolean {
  return levelRank(level) >= levelRank(target);
}

type CoverageSkill = Pick<Skill, "id" | "level" | "status">;

/**
 * Whether one requirement is met: its linked skill exists, is not Deferred and has reached
 * the requirement's target. An unlinked requirement, or one whose skill is gone, is open.
 */
export function requirementMet(
  requirement: Pick<RoleRequirement, "skillId" | "target">,
  skills: ReadonlyMap<string, CoverageSkill>,
): boolean {
  const skill = requirement.skillId ? skills.get(requirement.skillId) : undefined;
  return Boolean(skill && skill.status !== "deferred" && reaches(skill.level, requirement.target));
}

export type RoleCoverage = {
  mustMet: number;
  must: number;
  niceMet: number;
  nice: number;
  /** A target role whose every must-have is met (and that has at least one). */
  ready: boolean;
};

/** How well the learner covers a role, from their skills alone. */
export function roleCoverage(
  role: Pick<SkillRole, "relation" | "requirements">,
  skills: readonly CoverageSkill[],
): RoleCoverage {
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const coverage = { mustMet: 0, must: 0, niceMet: 0, nice: 0 };
  for (const requirement of role.requirements) {
    const met = requirementMet(requirement, byId);
    if (requirement.mandatory) {
      coverage.must += 1;
      coverage.mustMet += met ? 1 : 0;
    } else {
      coverage.nice += 1;
      coverage.niceMet += met ? 1 : 0;
    }
  }
  return {
    ...coverage,
    ready: role.relation === "target" && coverage.must > 0 && coverage.mustMet === coverage.must,
  };
}

/** Roles grouped by relation in `ROLE_RELATIONS` order, by name within a group; empty groups left out. */
export function groupRoles<T extends Pick<SkillRole, "relation" | "name">>(
  roles: readonly T[],
  locale = "en",
): { relation: RoleRelation; roles: T[] }[] {
  return ROLE_RELATIONS.map((relation) => ({
    relation,
    roles: roles
      .filter((role) => role.relation === relation)
      .sort((a, b) => a.name.localeCompare(b.name, locale, { sensitivity: "base" })),
  })).filter((group) => group.roles.length > 0);
}

/** One source of a draft: the requirements of a pasted text or of a brief. */
export type DraftSource = {
  origin: Extract<RoleOrigin, "text" | "brief">;
  requirements: readonly Pick<Requirement, "id" | "skill" | "text" | "category" | "mandatory">[];
};

/**
 * Merges the requirements of several sources into one draft. A requirement is a must-have
 * when at least half of all sources require it; it is ordered by how many sources name it,
 * then must-haves first, then as first seen. At most `ROLE_LIMITS.draft` are kept.
 */
export function mergeRoleSources(sources: readonly DraftSource[]): DraftRequirement[] {
  const needed = Math.ceil(sources.length / 2);
  const merged = new Map<
    string,
    {
      first: number;
      named: number;
      required: number;
      item: DraftSource["requirements"][number];
      origin: DraftSource["origin"];
    }
  >();
  let order = 0;
  for (const source of sources) {
    const seen = new Set<string>();
    for (const requirement of source.requirements) {
      if (seen.has(requirement.id)) {
        continue;
      }
      seen.add(requirement.id);
      const entry = merged.get(requirement.id);
      if (entry) {
        entry.named += 1;
        entry.required += requirement.mandatory ? 1 : 0;
      } else {
        merged.set(requirement.id, {
          first: order++,
          named: 1,
          required: requirement.mandatory ? 1 : 0,
          item: requirement,
          origin: source.origin,
        });
      }
    }
  }
  return [...merged.values()]
    .map((entry) => ({ ...entry, mandatory: entry.required >= needed }))
    .sort(
      (a, b) => b.named - a.named || Number(b.mandatory) - Number(a.mandatory) || a.first - b.first,
    )
    .slice(0, ROLE_LIMITS.draft)
    .map((entry) => ({
      id: entry.item.id,
      skill: entry.item.skill,
      text: entry.item.text,
      category: entry.item.category,
      mandatory: entry.mandatory,
      target: defaultTarget(entry.mandatory),
      origin: entry.origin,
      sources: entry.named,
      skillId: null,
      suggested: false,
    }));
}

/** A draft requirement from the model's knowledge, with its target checked. */
export function knowledgeRequirement(input: {
  skill: string;
  text: string;
  category: RequirementCategory;
  mandatory: boolean;
  target: unknown;
}): DraftRequirement {
  const target = (ROLE_TARGETS as readonly unknown[]).includes(input.target)
    ? (input.target as RoleTarget)
    : defaultTarget(input.mandatory);
  return {
    id: requirementId(input.category, input.skill),
    skill: input.skill,
    text: input.text,
    category: input.category,
    mandatory: input.mandatory,
    target,
    origin: "knowledge",
    sources: 0,
    skillId: null,
    suggested: false,
  };
}

type LinkSkill = Pick<Skill, "id" | "name" | "aliases">;

/**
 * Links each unlinked requirement to the learner's skill of the same name or alias. A skill
 * serves one requirement of a draft at most; the first requirement keeps it.
 */
export function linkRequirements<
  T extends Pick<DraftRequirement, "skill" | "skillId" | "suggested">,
>(draft: readonly T[], skills: readonly LinkSkill[]): T[] {
  const used = new Set(draft.map((requirement) => requirement.skillId).filter(Boolean));
  return draft.map((requirement) => {
    if (requirement.skillId) {
      return requirement;
    }
    const skill = findSkill(
      skills.filter((candidate) => !used.has(candidate.id)),
      requirement.skill,
    );
    if (!skill) {
      return requirement;
    }
    used.add(skill.id);
    return { ...requirement, skillId: skill.id, suggested: false };
  });
}

/**
 * Applies the model's link proposals (requirement id → skill id) to requirements still
 * unlinked. A proposal is kept only for a skill of the learner that no other requirement of
 * the draft uses, and is marked as suggested.
 */
export function withSuggestedLinks<
  T extends Pick<DraftRequirement, "id" | "skillId" | "suggested">,
>(draft: readonly T[], proposals: ReadonlyMap<string, string>, skillIds: ReadonlySet<string>): T[] {
  const used = new Set(draft.map((requirement) => requirement.skillId).filter(Boolean));
  return draft.map((requirement) => {
    const skillId = proposals.get(requirement.id);
    if (requirement.skillId || !skillId || !skillIds.has(skillId) || used.has(skillId)) {
      return requirement;
    }
    used.add(skillId);
    return { ...requirement, skillId, suggested: true };
  });
}
