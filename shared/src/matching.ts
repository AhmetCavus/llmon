import { z } from "zod";
import {
  BRIEF_LIMITS,
  briefFingerprint,
  MATCH_STATES,
  type Brief,
  type Cite,
  type Decision,
  type MatchResult,
  type Requirement,
} from "./briefs.js";
import type { Experience } from "./experience.js";
import { findSkill, type Skill } from "./skills.js";

/**
 * llmon's matching rules. The model only proposes a state and citations per requirement;
 * these pure functions decide what the learner sees, so the outcome is reproducible.
 */

/** The profile as the judgement prompt labels it: E01… for experience, S01… for skills. */
export type ProfileLabels = ReadonlyMap<string, Cite>;

export function profileLabels(
  experience: readonly Pick<Experience, "id">[],
  skills: readonly Pick<Skill, "id">[],
): Map<string, Cite> {
  const labels = new Map<string, Cite>();
  const number = (index: number) => String(index + 1).padStart(2, "0");
  experience.forEach((entry, index) =>
    labels.set(`E${number(index)}`, { kind: "experience", id: entry.id }),
  );
  skills.forEach((skill, index) =>
    labels.set(`S${number(index)}`, { kind: "skill", id: skill.id }),
  );
  return labels;
}

/**
 * Rule 5 first: a requirement whose skill names an Established skill (by name or alias) is
 * direct without asking the model, citing that skill and its experience.
 */
export function exactMatches(
  requirements: readonly Requirement[],
  skills: readonly Pick<Skill, "id" | "name" | "aliases" | "status" | "experienceIds">[],
): Map<string, MatchResult> {
  const established = skills.filter((skill) => skill.status === "established");
  const results = new Map<string, MatchResult>();
  for (const requirement of requirements) {
    const skill = findSkill(established, requirement.skill);
    if (skill) {
      results.set(requirement.id, {
        state: "direct",
        cites: [
          { kind: "skill", id: skill.id },
          ...skill.experienceIds.map((id): Cite => ({ kind: "experience", id })),
        ],
        note: "",
        rule: "exact",
      });
    }
  }
  return results;
}

const rawJudgement = z.object({
  results: z.array(
    z
      .object({
        requirement: z.unknown(),
        state: z.unknown(),
        cites: z.unknown(),
        note: z.unknown(),
      })
      .partial(),
  ),
});

const SUPPORTING: ReadonlySet<string> = new Set(["direct", "transferable", "partial"]);

const unknownResult = (rule: MatchResult["rule"]): MatchResult => ({
  state: "unknown",
  cites: [],
  note: "",
  rule,
});

/**
 * Applies rules 1–4 to the model's answer for `requirements`, numbered from 1 in the order
 * given. Every requirement gets a result; one the answer does not cover stays unknown.
 */
export function validateJudgement(
  raw: unknown,
  requirements: readonly Requirement[],
  labels: ProfileLabels,
): Map<string, MatchResult> {
  const results = new Map<string, MatchResult>();
  const parsed = rawJudgement.safeParse(raw);
  const answers = parsed.success ? parsed.data.results : [];
  for (const answer of answers) {
    const number = typeof answer.requirement === "number" ? answer.requirement : NaN;
    const requirement = Number.isInteger(number) ? requirements[number - 1] : undefined;
    // Rule 4: an extra number is ignored; a repeated one keeps the first answer.
    if (!requirement || results.has(requirement.id)) {
      continue;
    }
    const state = (MATCH_STATES as readonly unknown[]).includes(answer.state)
      ? (answer.state as MatchResult["state"])
      : "unknown";
    // Rule 1: only labels from the prompt's table count, each once.
    const cites: Cite[] = [];
    const seen = new Set<string>();
    for (const label of Array.isArray(answer.cites) ? answer.cites : []) {
      const cite = typeof label === "string" ? labels.get(label.trim().toUpperCase()) : undefined;
      if (cite && !seen.has(cite.id)) {
        seen.add(cite.id);
        cites.push(cite);
      }
    }
    const note =
      typeof answer.note === "string"
        ? answer.note.replace(/\s+/g, " ").trim().slice(0, BRIEF_LIMITS.note)
        : "";
    if (SUPPORTING.has(state) && cites.length === 0) {
      // Rule 2: a supporting state needs evidence the learner actually has.
      results.set(requirement.id, unknownResult("uncited"));
    } else if (state === "gap" && cites.length === 0) {
      // Rule 3: missing documentation is not missing experience.
      results.set(requirement.id, unknownResult("undocumented"));
    } else if (state === "unknown") {
      results.set(requirement.id, { state, cites: [], note, rule: "model" });
    } else {
      results.set(requirement.id, { state, cites, note, rule: "model" });
    }
  }
  for (const requirement of requirements) {
    if (!results.has(requirement.id)) {
      results.set(requirement.id, unknownResult("unanswered"));
    }
  }
  return results;
}

/**
 * The results to store after a matching run: exact matches, the model's validated results
 * for the judged requirements, and earlier results for decided requirements, which are not
 * judged again.
 */
export function combineResults(
  requirements: readonly Requirement[],
  exact: ReadonlyMap<string, MatchResult>,
  judged: ReadonlyMap<string, MatchResult>,
  previous: Readonly<Record<string, MatchResult>>,
): Record<string, MatchResult> {
  const results: Record<string, MatchResult> = {};
  for (const requirement of requirements) {
    const result =
      exact.get(requirement.id) ?? judged.get(requirement.id) ?? previous[requirement.id];
    if (result) {
      results[requirement.id] = result;
    }
  }
  return results;
}

/** Drops citations of entries that no longer exist; a supporting state left without any
 * becomes unknown, as rule 2 requires. */
export function withoutMissingCites(
  result: MatchResult,
  existing: ReadonlySet<string>,
): MatchResult {
  const cites = result.cites.filter((cite) => existing.has(cite.id));
  if (cites.length === result.cites.length) {
    return result;
  }
  if (cites.length === 0 && result.state !== "unknown") {
    return unknownResult(result.state === "gap" ? "undocumented" : "uncited");
  }
  return { ...result, cites };
}

export type RequirementReview = {
  requirement: Requirement;
  result: MatchResult | null;
  decision: Decision | null;
};

export type ReviewState = {
  requirements: RequirementReview[];
  total: number;
  decided: number;
  /** The first requirement still waiting for a decision. */
  nextOpen: string | null;
  /** Matching has run at least once for the current requirements. */
  matched: boolean;
  /** The profile, the requirements or the brief's text changed after the last matching run. */
  outdated: boolean;
};

/** What the brief review and the Dashboard show for a brief. */
export function reviewState(
  brief: Pick<Brief, "extraction" | "matching" | "decisions"> &
    Partial<Pick<Brief, "title" | "description">>,
  profileChangedAt: string | null,
): ReviewState {
  const requirements = brief.extraction?.requirements ?? [];
  const rows = requirements.map((requirement) => ({
    requirement,
    result: brief.matching?.results[requirement.id] ?? null,
    decision: brief.decisions[requirement.id] ?? null,
  }));
  const matching = brief.matching;
  const profileNewer =
    matching !== null &&
    profileChangedAt !== null &&
    (matching.profileChangedAt === null ||
      Date.parse(profileChangedAt) > Date.parse(matching.profileChangedAt));
  const requirementsNewer =
    matching !== null &&
    brief.extraction !== null &&
    Date.parse(brief.extraction.at) > Date.parse(matching.at);
  // The brief's own text changed after its requirements were extracted.
  const textChanged =
    matching !== null &&
    brief.extraction !== null &&
    brief.title !== undefined &&
    brief.description !== undefined &&
    briefFingerprint(brief.title, brief.description) !== brief.extraction.fingerprint;
  return {
    requirements: rows,
    total: rows.length,
    decided: rows.filter((row) => row.decision).length,
    nextOpen: rows.find((row) => !row.decision)?.requirement.id ?? null,
    matched: matching !== null && rows.some((row) => row.result),
    outdated: profileNewer || requirementsNewer || textChanged,
  };
}

/** Requirements the next matching run judges: those without a decision and no exact match. */
export function requirementsToJudge(
  requirements: readonly Requirement[],
  decisions: Readonly<Record<string, Decision>>,
  exact: ReadonlyMap<string, MatchResult>,
): Requirement[] {
  return requirements.filter(
    (requirement) => !decisions[requirement.id] && !exact.has(requirement.id),
  );
}
