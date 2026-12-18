import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";
import { JOB_ERRORS, JOB_STATES } from "./model.js";
import { ROLE_LIMITS, type SkillRole } from "./roles.js";
import { findSkill, SKILL_LEVELS, SKILL_LIMITS, skillKey, type Skill } from "./skills.js";

/**
 * Knowledge: the technologies, architectures, patterns, practices and guidelines a learner
 * knows or wants to know. A skill is something they can do, with a level and a plan; knowledge
 * is something they apply while doing it, so an item has neither. Items link to any number of
 * skills and roles and never change a role's coverage.
 */

/** The types of an item, in the order the Knowledge page groups them. */
export const KNOWLEDGE_KINDS = [
  "technology",
  "architecture",
  "pattern",
  "practice",
  "guideline",
] as const;
export type KnowledgeKind = (typeof KNOWLEDGE_KINDS)[number];

export const KNOWLEDGE_STATES = ["to_learn", "learning", "applied"] as const;
export type KnowledgeState = (typeof KNOWLEDGE_STATES)[number];

export const KNOWLEDGE_LIMITS = {
  name: SKILL_LIMITS.name,
  /** As long as a skill's outcome, so moving between the two never cuts text. */
  note: SKILL_LIMITS.outcome,
  items: 300,
  suggestions: 12,
} as const;

/** The comparison of item names: without case, spacing or accents, as for skill names. */
export const knowledgeKey = (name: string): string => skillKey(name);

export const knowledgeItemSchema = z.object({
  id: identifier,
  name: z.string(),
  key: z.string(),
  kind: z.enum(KNOWLEDGE_KINDS),
  state: z.enum(KNOWLEDGE_STATES),
  note: z.string(),
  skillIds: z.array(identifier),
  roleIds: z.array(identifier),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type KnowledgeItem = z.infer<typeof knowledgeItemSchema>;

const itemName = z
  .string()
  .transform((value) => value.replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1, "required").max(KNOWLEDGE_LIMITS.name, "too_long"))
  .refine((value) => knowledgeKey(value) !== "", "required");
const skillIds = z.array(identifier).max(SKILL_LIMITS.skills, "too_many").default([]);
const roleIds = z.array(identifier).max(ROLE_LIMITS.roles, "too_many").default([]);

export const knowledgeSaveSchema = z.object({
  name: itemName,
  kind: z.enum(KNOWLEDGE_KINDS),
  state: z.enum(KNOWLEDGE_STATES).default("to_learn"),
  note: z.string().trim().max(KNOWLEDGE_LIMITS.note, "too_long").default(""),
  skillIds,
  roleIds,
});
export type KnowledgeSave = z.input<typeof knowledgeSaveSchema>;

/** A new item named in a skill's or role's dialog; it starts as To learn. */
export const knowledgeNewSchema = z.object({ name: itemName, kind: z.enum(KNOWLEDGE_KINDS) });
export type KnowledgeNew = z.input<typeof knowledgeNewSchema>;

/** Sets every item of one skill or one role: `itemIds` and the new ones in `create`. */
export const knowledgeLinksSchema = z
  .object({
    skillId: identifier.optional(),
    roleId: identifier.optional(),
    itemIds: z.array(identifier).max(KNOWLEDGE_LIMITS.items, "too_many").default([]),
    create: z.array(knowledgeNewSchema).max(KNOWLEDGE_LIMITS.items, "too_many").default([]),
  })
  .refine((input) => Boolean(input.skillId) !== Boolean(input.roleId), "one_owner");
export type KnowledgeLinks = z.input<typeof knowledgeLinksSchema>;

/** Turns a skill into an item of the skills in `skillIds`. */
export const knowledgeFromSkillSchema = z
  .object({ skillId: identifier, kind: z.enum(KNOWLEDGE_KINDS), skillIds })
  .refine((input) => !input.skillIds.includes(input.skillId), {
    message: "own_skill",
    path: ["skillIds"],
  });
export type KnowledgeFromSkill = z.input<typeof knowledgeFromSkillSchema>;

/** What keeps a skill from being moved, because moving it would delete them. */
export const SKILL_HOLDINGS = ["sessions", "resources", "docs"] as const;
export type SkillHolding = (typeof SKILL_HOLDINGS)[number];

// ---------------------------------------------------------------------------------------
// Suggestions for one skill

export const knowledgeSuggestRequestSchema = z.object({
  name: z.string().trim().min(1, "required").max(SKILL_LIMITS.name, "too_long"),
  aliases: z
    .array(z.string().trim().max(SKILL_LIMITS.name))
    .max(SKILL_LIMITS.aliases * 2)
    .default([]),
  level: z.enum(SKILL_LEVELS).default("unassessed"),
  target: z.enum(SKILL_LEVELS).default("independent"),
  /** The names of the items the dialog holds now, saved or not. */
  linked: z
    .array(z.string().trim().max(KNOWLEDGE_LIMITS.name))
    .max(KNOWLEDGE_LIMITS.items)
    .default([]),
});
export type KnowledgeSuggestRequest = z.input<typeof knowledgeSuggestRequestSchema>;

export const knowledgeSuggestionSchema = z.object({
  name: z.string(),
  kind: z.enum(KNOWLEDGE_KINDS),
  /** The learner's item of that name, which accepting links; null for a new one. */
  itemId: identifier.nullable(),
});
export type KnowledgeSuggestion = z.infer<typeof knowledgeSuggestionSchema>;

export const knowledgeJobSchema = z.object({
  id: z.string(),
  state: z.enum(JOB_STATES),
  position: z.number().int().min(0),
  startedAt: z.string().datetime(),
  suggestions: z.array(knowledgeSuggestionSchema).nullable(),
  error: z.enum(JOB_ERRORS).nullable(),
});
export type KnowledgeJob = z.infer<typeof knowledgeJobSchema>;

/**
 * The model's answer as suggestions the learner can accept: known types and fitting names
 * only, each once, without items the skill already has and without the learner's skills. A
 * name the learner already keeps becomes a link to that item, with that item's own type.
 */
export function normaliseKnowledge(
  raw: unknown,
  context: {
    skill: Pick<Skill, "name" | "aliases">;
    linked: readonly string[];
    items: readonly Pick<KnowledgeItem, "id" | "name" | "key" | "kind">[];
    skills: readonly Pick<Skill, "name" | "aliases">[];
  },
): KnowledgeSuggestion[] {
  const value = raw && typeof raw === "object" ? (raw as { items?: unknown }).items : null;
  const byKey = new Map(context.items.map((item) => [item.key, item]));
  const seen = new Set(context.linked.map(knowledgeKey));
  const skills = [context.skill, ...context.skills];
  const result: KnowledgeSuggestion[] = [];
  for (const entry of Array.isArray(value) ? value : []) {
    const parsed = knowledgeNewSchema.safeParse(entry);
    if (!parsed.success) {
      continue;
    }
    const { name, kind } = parsed.data;
    const key = knowledgeKey(name);
    if (seen.has(key) || findSkill(skills, name)) {
      continue;
    }
    seen.add(key);
    const item = byKey.get(key);
    result.push(
      item ? { name: item.name, kind: item.kind, itemId: item.id } : { name, kind, itemId: null },
    );
  }
  return result.slice(0, KNOWLEDGE_LIMITS.suggestions);
}

// ---------------------------------------------------------------------------------------
// Rules

/** The state a skill's item starts with when the skill is moved. */
export function stateFromSkill(status: Skill["status"]): KnowledgeState {
  if (status === "established") {
    return "applied";
  }
  return status === "learning" ? "learning" : "to_learn";
}

export type RoleKnowledge<T> = {
  item: T;
  /** Linked to the role itself; otherwise it comes through `skillIds`. */
  direct: boolean;
  /** The role's linked skills that have the item. */
  skillIds: string[];
};

type Linked = Pick<KnowledgeItem, "skillIds" | "roleIds">;

/** A role's items: those linked to it and those of its linked skills, each once, direct first. */
export function roleKnowledge<T extends Linked>(
  role: Pick<SkillRole, "id" | "requirements">,
  items: readonly T[],
): RoleKnowledge<T>[] {
  const required = new Set(role.requirements.flatMap((requirement) => requirement.skillId ?? []));
  const found = items
    .map((item) => ({
      item,
      direct: item.roleIds.includes(role.id),
      skillIds: item.skillIds.filter((id) => required.has(id)),
    }))
    .filter((entry) => entry.direct || entry.skillIds.length > 0);
  return [...found.filter((entry) => entry.direct), ...found.filter((entry) => !entry.direct)];
}

export type KnowledgeFilters = {
  kind?: KnowledgeKind;
  state?: KnowledgeState;
  skillId?: string;
  roleId?: string;
};

/** The items matching every given filter; a role's items include those of its linked skills. */
export function filterKnowledge<T extends Linked & Pick<KnowledgeItem, "kind" | "state">>(
  items: readonly T[],
  filters: KnowledgeFilters,
  roles: readonly Pick<SkillRole, "id" | "requirements">[],
): T[] {
  const role = filters.roleId ? roles.find((entry) => entry.id === filters.roleId) : undefined;
  const ofRole = new Set(role ? roleKnowledge(role, items).map((entry) => entry.item) : []);
  return items.filter((item) => {
    const matchesKind = !filters.kind || item.kind === filters.kind;
    const matchesState = !filters.state || item.state === filters.state;
    const matchesSkill = !filters.skillId || item.skillIds.includes(filters.skillId);
    const matchesRole = !filters.roleId || ofRole.has(item);
    return matchesKind && matchesState && matchesSkill && matchesRole;
  });
}

/** Items by type in `KNOWLEDGE_KINDS` order, by name within a type; empty types left out. */
export function groupKnowledge<T extends Pick<KnowledgeItem, "kind" | "name">>(
  items: readonly T[],
  locale = "en",
): { kind: KnowledgeKind; items: T[] }[] {
  return KNOWLEDGE_KINDS.map((kind) => ({
    kind,
    items: items
      .filter((item) => item.kind === kind)
      .sort((a, b) => a.name.localeCompare(b.name, locale, { sensitivity: "base" })),
  })).filter((group) => group.items.length > 0);
}

/** The filters in an address (`?type=&state=&skill=&role=`); unknown values are ignored. */
export function knowledgeFiltersOf(query: URLSearchParams): KnowledgeFilters {
  const id = (name: string) => {
    const value = query.get(name);
    return value && identifier.safeParse(value).success ? value : undefined;
  };
  return {
    kind: KNOWLEDGE_KINDS.find((kind) => kind === query.get("type")),
    state: KNOWLEDGE_STATES.find((state) => state === query.get("state")),
    skillId: id("skill"),
    roleId: id("role"),
  };
}

/** The address query of some filters. */
export function knowledgeQuery(filters: KnowledgeFilters): Record<string, string> {
  return {
    ...(filters.kind ? { type: filters.kind } : {}),
    ...(filters.state ? { state: filters.state } : {}),
    ...(filters.skillId ? { skill: filters.skillId } : {}),
    ...(filters.roleId ? { role: filters.roleId } : {}),
  };
}
