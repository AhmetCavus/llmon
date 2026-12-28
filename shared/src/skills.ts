import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";
import { JOB_ERRORS, JOB_STATES } from "./model.js";
import { calendarDate, optionalHttpsUrl } from "./plans.js";

/**
 * The learner's skill profile: current and target level, status, outcome, evidence and where
 * each skill came from. Levels and statuses follow the design kit.
 */

export const SKILL_LEVELS = [
  "unassessed",
  "new",
  "exploring",
  "practising",
  "independent",
  "advanced",
] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const SKILL_STATUSES = ["needs_review", "learning", "established", "deferred"] as const;
export type SkillStatus = (typeof SKILL_STATUSES)[number];

export const SKILL_SOURCE_KINDS = ["cv", "manual", "brief", "role"] as const;
export type SkillSourceKind = (typeof SKILL_SOURCE_KINDS)[number];

export const SKILL_LIMITS = {
  name: 60,
  aliases: 10,
  outcome: 200,
  evidenceNote: 900,
  experienceIds: 40,
  sources: 20,
  skills: 500,
  certification: 120,
  certifications: 5,
  strategyText: 300,
  milestones: 8,
  milestoneText: 120,
  docsOutline: 3_000,
} as const;

/** The colours a learning goal can have; the web maps each name to light and dark values. */
export const SKILL_COLORS = [
  "lime",
  "sea",
  "violet",
  "coral",
  "amber",
  "rose",
  "teal",
  "sky",
  "olive",
  "slate",
] as const;
export type SkillColor = (typeof SKILL_COLORS)[number];

/** A stable colour for a skill stored before colours existed, from its id. */
export function fallbackSkillColor(id: string): SkillColor {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return SKILL_COLORS[hash % SKILL_COLORS.length]!;
}

/** The colour for a new skill: the first of the least-used ones, so goals stay apart. */
export function nextSkillColor(used: readonly SkillColor[]): SkillColor {
  const counts = new Map(SKILL_COLORS.map((color) => [color, 0]));
  for (const color of used) {
    counts.set(color, (counts.get(color) ?? 0) + 1);
  }
  const least = Math.min(...counts.values());
  return SKILL_COLORS.find((color) => counts.get(color) === least)!;
}

/**
 * What a learning goal's weekly plans work toward: a certification, a project or portfolio
 * piece, a job or brief requirement, or simply reaching the target level.
 */
export const SKILL_STRATEGY_KINDS = ["certification", "project", "requirement", "level"] as const;
export type SkillStrategyKind = (typeof SKILL_STRATEGY_KINDS)[number];

/** A certification of a strategic goal; its link is only shown and opened, never fetched. */
export const certificationSchema = z
  .object({
    name: z.string().trim().max(SKILL_LIMITS.certification, "too_long"),
    url: optionalHttpsUrl,
  })
  .refine(({ name, url }) => name !== "" || url === "", { path: ["name"], message: "required" });
export type Certification = z.infer<typeof certificationSchema>;

/**
 * Certifications in the learner's order: names on one line, no blanks, each name once. The
 * first entry of a name stays and takes a repetition's link if it has none.
 */
export function cleanCertifications(entries: readonly Certification[]): Certification[] {
  const byKey = new Map<string, Certification>();
  for (const entry of entries) {
    const name = entry.name.replace(/\s+/g, " ").trim();
    const key = name.toLowerCase();
    if (key) {
      const first = byKey.get(key);
      byKey.set(key, { name: first?.name ?? name, url: first?.url || entry.url });
    }
  }
  return [...byKey.values()];
}

export const skillStrategySchema = z.object({
  kind: z.enum(SKILL_STRATEGY_KINDS),
  /** Only for a certification goal, the first one first; empty asks the plan to suggest one. */
  certifications: z
    .array(certificationSchema)
    .max(SKILL_LIMITS.certifications * 2, "too_many")
    .default([])
    .transform(cleanCertifications)
    .refine((entries) => entries.length <= SKILL_LIMITS.certifications, "too_many"),
  description: z.string().trim().max(SKILL_LIMITS.strategyText, "too_long").default(""),
  targetDate: z.union([calendarDate, z.literal("")]).default(""),
});
export type SkillStrategy = z.infer<typeof skillStrategySchema>;

/**
 * A strategic goal as it was stored. Certifications saved before they could have a link are
 * names, and before there could be several, one name in `certification`.
 */
export function storedStrategy(value: unknown): unknown {
  if (!value || typeof value !== "object") {
    return null;
  }
  const { certification, ...strategy } = value as Record<string, unknown>;
  const stored = strategy.certifications ?? (certification ? [certification] : []);
  const certifications = (Array.isArray(stored) ? stored : []).map((entry: unknown) =>
    typeof entry === "string" ? { name: entry, url: "" } : entry,
  );
  return { ...strategy, certifications };
}

/**
 * The key two skill names share when they mean the same skill: lower case, accents removed,
 * and spaces, hyphens, underscores and dots ignored ("Node.js" = "node js" = "NodeJS").
 */
export function skillKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[\s\-_.]+/g, "");
}

export const skillSourceSchema = z.object({
  kind: z.enum(SKILL_SOURCE_KINDS),
  briefId: identifier.optional(),
  requirementId: z.string().max(32).optional(),
  roleId: identifier.optional(),
});
export type SkillSource = z.infer<typeof skillSourceSchema>;

const name = z.string().trim().min(1, "required").max(SKILL_LIMITS.name, "too_long");

/** A milestone's identity: kept through edits and reordering, so later features can refer to it. */
export const milestoneId = z.string().regex(/^[a-f0-9]{16}$/, "invalid_id");

/**
 * One step toward a skill's target that the learner can tick. `doneAt` is the learner's local
 * date when it was ticked, null while open.
 */
export const milestoneSchema = z.object({
  id: milestoneId,
  text: z.string(),
  done: z.boolean(),
  doneAt: calendarDate.nullable(),
});
export type Milestone = z.infer<typeof milestoneSchema>;

/** A milestone as the learner edits it; a new one has no id yet. */
export const milestoneInputSchema = z.object({
  id: milestoneId.optional(),
  text: z.string().trim().min(1, "required").max(SKILL_LIMITS.milestoneText, "too_long"),
  done: z.boolean().default(false),
});
export type MilestoneInput = z.input<typeof milestoneInputSchema>;

export const skillInputSchema = z.object({
  name,
  aliases: z
    .array(z.string().trim().max(SKILL_LIMITS.name, "too_long"))
    .max(SKILL_LIMITS.aliases * 2)
    .default([])
    .transform((aliases) => aliases.filter(Boolean)),
  level: z.enum(SKILL_LEVELS).default("unassessed"),
  target: z.enum(SKILL_LEVELS).default("independent"),
  status: z.enum(SKILL_STATUSES).default("learning"),
  outcome: z.string().trim().max(SKILL_LIMITS.outcome, "too_long").default(""),
  evidenceNote: z.string().trim().max(SKILL_LIMITS.evidenceNote, "too_long").default(""),
  experienceIds: z.array(identifier).max(SKILL_LIMITS.experienceIds).default([]),
  /** Omitted on an update keeps the stored strategic goal; null removes it. */
  strategy: skillStrategySchema.nullable().optional(),
  /** Omitted keeps the stored colour; a new skill without one gets the least-used colour. */
  color: z.enum(SKILL_COLORS).optional(),
  /** Omitted keeps the stored milestones. */
  milestones: z.array(milestoneInputSchema).max(SKILL_LIMITS.milestones, "too_many").optional(),
  /** The learner's local date, used as the done date of a milestone ticked now. */
  today: calendarDate.optional(),
});
export type SkillInput = z.input<typeof skillInputSchema>;

export const skillSchema = z.object({
  id: identifier,
  name: z.string(),
  key: z.string(),
  aliases: z.array(z.string()),
  level: z.enum(SKILL_LEVELS),
  target: z.enum(SKILL_LEVELS),
  status: z.enum(SKILL_STATUSES),
  outcome: z.string(),
  evidenceNote: z.string(),
  experienceIds: z.array(identifier),
  strategy: skillStrategySchema.nullable().default(null),
  color: z.enum(SKILL_COLORS).default("lime"),
  milestones: z.array(milestoneSchema).default([]),
  sources: z.array(skillSourceSchema),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type Skill = z.infer<typeof skillSchema>;

/** Several of the learner's skills at once, as the Skills page selects them; ids kept once. */
const skillIds = z
  .array(identifier)
  .min(1)
  .max(SKILL_LIMITS.skills)
  .transform((ids) => [...new Set(ids)]);

export const skillBulkDeleteSchema = z.object({ ids: skillIds });
export type SkillBulkDelete = z.input<typeof skillBulkDeleteSchema>;

export const skillBulkStatusSchema = z.object({ ids: skillIds, status: z.enum(SKILL_STATUSES) });
export type SkillBulkStatus = z.input<typeof skillBulkStatusSchema>;

export const skillBulkResultSchema = z.object({ ids: z.array(identifier) });
export type SkillBulkResult = z.infer<typeof skillBulkResultSchema>;

/** Aliases kept once each, without the skill's own name. */
export function cleanAliases(skillName: string, aliases: readonly string[]): string[] {
  const own = skillKey(skillName);
  const seen = new Set<string>([own]);
  const result: string[] = [];
  for (const alias of aliases) {
    const trimmed = alias.replace(/\s+/g, " ").trim();
    const key = skillKey(trimmed);
    if (key && !seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result.slice(0, SKILL_LIMITS.aliases);
}

/** Every key a skill answers to: its name and its aliases. */
export function skillKeys(skill: Pick<Skill, "name" | "aliases">): string[] {
  return [skillKey(skill.name), ...skill.aliases.map(skillKey)].filter(Boolean);
}

/** The skill a name refers to, by name or alias. */
export function findSkill<T extends Pick<Skill, "name" | "aliases">>(
  skills: readonly T[],
  skillName: string,
): T | undefined {
  const key = skillKey(skillName);
  return key ? skills.find((skill) => skillKeys(skill).includes(key)) : undefined;
}

export type SkillFilter = "all" | SkillStatus;

export type SkillStatusCounts = Record<SkillFilter, number>;

/** How many skills each Skills filter shows, for the tabs and the Dashboard. */
export function skillStatusCounts(skills: readonly Pick<Skill, "status">[]): SkillStatusCounts {
  const counts: SkillStatusCounts = {
    all: skills.length,
    needs_review: 0,
    learning: 0,
    established: 0,
    deferred: 0,
  };
  for (const skill of skills) {
    counts[skill.status] += 1;
  }
  return counts;
}

/** Skills shown under a filter, in a stable order (by name). */
export function filterSkills<T extends Pick<Skill, "status" | "name">>(
  skills: readonly T[],
  filter: SkillFilter,
  locale = "en",
): T[] {
  return skills
    .filter((skill) => filter === "all" || skill.status === filter)
    .sort((a, b) => a.name.localeCompare(b.name, locale, { sensitivity: "base" }));
}

/**
 * The milestones to store after an edit: an input with a known id keeps that milestone's
 * identity and done date; a newly ticked one gets `today`, an unticked one loses its date.
 */
export function nextMilestones(
  stored: readonly Milestone[],
  input: readonly z.output<typeof milestoneInputSchema>[],
  today: string,
  newId: () => string,
): Milestone[] {
  const byId = new Map(stored.map((milestone) => [milestone.id, milestone]));
  const used = new Set<string>();
  return input.slice(0, SKILL_LIMITS.milestones).map((item) => {
    const previous = item.id && !used.has(item.id) ? byId.get(item.id) : undefined;
    const id = previous ? previous.id : newId();
    used.add(id);
    return {
      id,
      text: item.text,
      done: item.done,
      doneAt: item.done ? ((previous?.done ? previous.doneAt : null) ?? today) : null,
    };
  });
}

// ---------------------------------------------------------------------------------------
// Suggested details for a skill: the model proposes, the learner accepts part by part.

export const skillDetailsRequestSchema = z.object({
  name,
  aliases: z
    .array(z.string().trim().max(SKILL_LIMITS.name))
    .max(SKILL_LIMITS.aliases * 2)
    .default([]),
  level: z.enum(SKILL_LEVELS).default("unassessed"),
  target: z.enum(SKILL_LEVELS).default("independent"),
  /** Labels and headings of the documentation in the dialog (`docsOutline`). */
  outline: z.string().trim().max(SKILL_LIMITS.docsOutline, "too_long").default(""),
});
export type SkillDetailsRequest = z.input<typeof skillDetailsRequestSchema>;

export const skillDetailsSchema = z.object({
  outcome: z.string(),
  aliases: z.array(z.string()),
  milestones: z.array(z.string()),
  /** Empty when no certification fits. */
  certification: z.string(),
});
export type SkillDetails = z.infer<typeof skillDetailsSchema>;

export const skillDetailsJobSchema = z.object({
  id: z.string(),
  state: z.enum(JOB_STATES),
  position: z.number().int().min(0),
  startedAt: z.string().datetime(),
  details: skillDetailsSchema.nullable(),
  error: z.enum(JOB_ERRORS).nullable(),
});
export type SkillDetailsJob = z.infer<typeof skillDetailsJobSchema>;
