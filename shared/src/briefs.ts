import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";
import { SKILL_LEVELS, skillKey } from "./skills.js";

/**
 * Project briefs: a project description the learner wants to work on, split into
 * requirements that are matched against the learner's experience and skills.
 */

export const BRIEF_LIMITS = {
  title: 120,
  url: 500,
  description: 20_000,
  minDescription: 20,
  requirements: 40,
  requirementText: 300,
  requirementSkill: 60,
  note: 300,
  briefs: 200,
} as const;

export const REQUIREMENT_CATEGORIES = [
  "technical",
  "methodology",
  "domain",
  "language",
  "certification",
  "other",
] as const;
export type RequirementCategory = (typeof REQUIREMENT_CATEGORIES)[number];

/**
 * 64-bit FNV-1a over the UTF-8 bytes, as 16 hex characters. Deterministic in the browser and
 * on the server, so ids and fingerprints agree everywhere.
 */
export function stableHash(text: string): string {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(text)) {
    hash ^= BigInt(byte);
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, "0");
}

/**
 * A requirement's stable identity: its category and normalised skill (or wording when it
 * names no skill). Decisions are stored under this id, so they survive re-extraction.
 */
export function requirementId(category: RequirementCategory, skillOrText: string): string {
  return stableHash(`${category}:${skillKey(skillOrText)}`);
}

/** Changes whenever the title or description changes in more than spacing. */
export function briefFingerprint(title: string, description: string): string {
  const normal = (value: string) => value.replace(/\s+/g, " ").trim().toLowerCase();
  return stableHash(`${normal(title)}\n${normal(description)}`);
}

const projectUrl = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .max(BRIEF_LIMITS.url, "too_long")
    .transform((value) => (/^https?:\/\//i.test(value) ? value : `https://${value}`))
    .pipe(z.string().regex(/^https?:\/\/[^\s/?#@]+\.[^\s/?#@]+(?:[/?#]\S*)?$/i, "invalid_url")),
]);

export const briefInputSchema = z.object({
  title: z.string().trim().min(1, "required").max(BRIEF_LIMITS.title, "too_long"),
  /** Kept as a reference for the learner; llmon never fetches it. */
  url: projectUrl.default(""),
  description: z
    .string()
    .transform((value) => value.replace(/\r\n?/g, "\n").trim())
    .pipe(
      z
        .string()
        .min(BRIEF_LIMITS.minDescription, "too_short")
        .max(BRIEF_LIMITS.description, "too_long"),
    ),
});
export type BriefInput = z.input<typeof briefInputSchema>;

export const requirementSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{16}$/),
  /** The brief's own wording. */
  text: z.string(),
  /** The normalised skill name the requirement asks for. */
  skill: z.string(),
  mandatory: z.boolean(),
  category: z.enum(REQUIREMENT_CATEGORIES),
  /** Added or changed by the learner; re-extraction keeps it. */
  edited: z.boolean(),
});
export type Requirement = z.infer<typeof requirementSchema>;

/**
 * One requirement as the learner edits it; the id follows from category and skill. `id` is
 * the requirement it replaces, so a decision moves with an edit that changes the id.
 */
export const requirementInputSchema = z.object({
  id: z
    .string()
    .regex(/^[a-f0-9]{16}$/)
    .optional(),
  text: z.string().trim().min(1, "required").max(BRIEF_LIMITS.requirementText, "too_long"),
  skill: z.string().trim().max(BRIEF_LIMITS.requirementSkill, "too_long").default(""),
  mandatory: z.boolean().default(true),
  category: z.enum(REQUIREMENT_CATEGORIES).default("technical"),
});
export type RequirementInput = z.input<typeof requirementInputSchema>;

export const requirementsInputSchema = z.object({
  requirements: z.array(requirementInputSchema).max(BRIEF_LIMITS.requirements, "too_many"),
});

/** Builds a requirement with its stable id; the skill defaults to the wording. */
export function makeRequirement(
  input: Omit<z.output<typeof requirementInputSchema>, "id">,
  edited: boolean,
): Requirement {
  const skill = input.skill || input.text.slice(0, BRIEF_LIMITS.requirementSkill);
  return {
    id: requirementId(input.category, skill),
    text: input.text,
    skill,
    mandatory: input.mandatory,
    category: input.category,
    edited,
  };
}

/** Requirements kept once per id; the first one wins. */
export function uniqueRequirements(requirements: readonly Requirement[]): Requirement[] {
  const seen = new Set<string>();
  return requirements.filter((requirement) => {
    if (seen.has(requirement.id)) {
      return false;
    }
    seen.add(requirement.id);
    return true;
  });
}

export const MATCH_STATES = ["direct", "transferable", "partial", "gap", "unknown"] as const;
export type MatchState = (typeof MATCH_STATES)[number];

/**
 * Why a requirement has its state: the model's judgement, an exact skill match, or one of
 * llmon's rules that replaced a claim the model could not support.
 */
export const MATCH_RULES = ["model", "exact", "uncited", "undocumented", "unanswered"] as const;
export type MatchRule = (typeof MATCH_RULES)[number];

export const CITE_KINDS = ["experience", "skill"] as const;

export const citeSchema = z.object({ kind: z.enum(CITE_KINDS), id: identifier });
export type Cite = z.infer<typeof citeSchema>;

export const matchResultSchema = z.object({
  state: z.enum(MATCH_STATES),
  cites: z.array(citeSchema),
  note: z.string(),
  rule: z.enum(MATCH_RULES),
});
export type MatchResult = z.infer<typeof matchResultSchema>;

export const DECISION_KINDS = ["confirm", "learn", "skip"] as const;
export type DecisionKind = (typeof DECISION_KINDS)[number];

export const decisionSchema = z.object({
  kind: z.enum(DECISION_KINDS),
  skillId: identifier.nullable(),
  at: isoTimestamp,
});
export type Decision = z.infer<typeof decisionSchema>;

/** What the learner chooses for one requirement. */
export const decisionInputSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("confirm"),
    level: z.enum(SKILL_LEVELS).refine((level) => level !== "unassessed", "required"),
    experienceIds: z.array(identifier).max(40).default([]),
    evidenceNote: z.string().trim().max(900, "too_long").default(""),
  }),
  z.object({
    kind: z.literal("learn"),
    target: z.enum(SKILL_LEVELS).refine((level) => level !== "unassessed", "required"),
    outcome: z.string().trim().max(200, "too_long").default(""),
  }),
  z.object({ kind: z.literal("skip") }),
]);
export type DecisionInput = z.input<typeof decisionInputSchema>;

export const briefSchema = z.object({
  id: identifier,
  title: z.string(),
  url: z.string(),
  description: z.string(),
  extraction: z
    .object({
      fingerprint: z.string(),
      at: isoTimestamp,
      requirements: z.array(requirementSchema),
    })
    .nullable(),
  matching: z
    .object({
      at: isoTimestamp,
      /** When the profile last changed at the time of matching; null if never. */
      profileChangedAt: isoTimestamp.nullable(),
      results: z.record(matchResultSchema),
    })
    .nullable(),
  decisions: z.record(decisionSchema),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type Brief = z.infer<typeof briefSchema>;

/** A brief as listed on the Dashboard and the Skills page. */
export const briefSummarySchema = z.object({
  id: identifier,
  title: z.string(),
  total: z.number().int(),
  decided: z.number().int(),
  /** The first requirement still waiting for a decision. */
  nextOpen: z.string().nullable(),
  matched: z.boolean(),
  outdated: z.boolean(),
  updatedAt: isoTimestamp,
});
export type BriefSummary = z.infer<typeof briefSummarySchema>;

/** One brief with what its review needs to tell whether results are outdated. */
export const briefViewSchema = z.object({
  brief: briefSchema,
  /** When the learner's experience or skills last changed; null if never. */
  profileChangedAt: isoTimestamp.nullable(),
});
export type BriefView = z.infer<typeof briefViewSchema>;

/** A queued brief analysis: step 1 extracts, step 2 judges. */
export const briefJobSchema = z.object({
  id: z.string(),
  briefId: identifier,
  state: z.enum(["queued", "reading", "done", "failed"]),
  position: z.number().int().min(0),
  step: z.number().int().min(0),
  steps: z.number().int().min(1),
  startedAt: z.string().datetime(),
  error: z.enum(["model_unavailable", "unreadable", "timeout", "cancelled"]).nullable(),
});
export type BriefJob = z.infer<typeof briefJobSchema>;

export const briefCreatedSchema = z.object({
  brief: briefSchema,
  /** The analysis started for it; null when the model is not available. */
  job: briefJobSchema.nullable(),
});
export type BriefCreated = z.infer<typeof briefCreatedSchema>;
