import {
  BRIEF_LIMITS,
  briefInputSchema,
  decisionInputSchema,
  findSkill,
  makeRequirement,
  requirementsInputSchema,
  reviewState,
  SKILL_LEVELS,
  uniqueRequirements,
  type Brief,
  type BriefCreated,
  type BriefSummary,
  type BriefView,
  type Decision,
  type Requirement,
  type Skill,
  type SkillLevel,
  type SkillSource,
} from "@llmon/shared";
import { ownedIds } from "../experience/experience.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import { cachedAvailability } from "../platform/inference/provider.js";
import { profileChangedAt } from "../profile/profileState.repository.js";
import * as skills from "../skills/skills.repository.js";
import { startAnalysis } from "./analysis.service.js";
import * as repository from "./briefs.repository.js";

function summaryOf(brief: Brief, changedAt: string | null): BriefSummary {
  const state = reviewState(brief, changedAt);
  return {
    id: brief.id,
    title: brief.title,
    total: state.total,
    decided: state.decided,
    nextOpen: state.nextOpen,
    matched: state.matched,
    outdated: state.outdated,
    updatedAt: brief.updatedAt,
  };
}

export async function summaries(account: Account): Promise<BriefSummary[]> {
  const [briefs, changedAt] = await Promise.all([
    repository.list(account.id),
    profileChangedAt(account.id),
  ]);
  return briefs.map((brief) => summaryOf(brief, changedAt));
}

async function owned(account: Account, id: string): Promise<Brief> {
  const brief = await repository.find(account.id, id);
  if (!brief) {
    throw notFound();
  }
  return brief;
}

export async function view(account: Account, id: string): Promise<BriefView> {
  const [brief, changedAt] = await Promise.all([owned(account, id), profileChangedAt(account.id)]);
  return { brief, profileChangedAt: changedAt };
}

/** Saves the brief and starts its analysis when the model is available. */
export async function create(account: Account, input: unknown): Promise<BriefCreated> {
  const fields = briefInputSchema.parse(input);
  if ((await repository.count(account.id)) >= BRIEF_LIMITS.briefs) {
    throw new LlmonError(409, "brief_limit");
  }
  const brief = await repository.create(account.id, fields);
  const job = (await cachedAvailability()) ? startAnalysis(account, brief.id) : null;
  return { brief, job };
}

/** Changing the text keeps requirements and decisions; the review then says it is outdated. */
export async function update(account: Account, id: string, input: unknown): Promise<Brief> {
  const fields = briefInputSchema.parse(input);
  const updated = await repository.update(account.id, id, fields);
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

const sameRequirement = (a: Requirement, b: Requirement) =>
  a.text === b.text &&
  a.skill === b.skill &&
  a.mandatory === b.mandatory &&
  a.category === b.category;

/**
 * Replaces the requirement list with the learner's edit. A requirement whose id changes
 * takes its decision and result along; added or changed requirements are marked edited, so
 * a later re-extraction keeps them.
 */
export async function saveRequirements(
  account: Account,
  id: string,
  input: unknown,
): Promise<Brief> {
  const { requirements: inputs } = requirementsInputSchema.parse(input);
  const brief = await owned(account, id);
  const previous = new Map(
    (brief.extraction?.requirements ?? []).map((entry) => [entry.id, entry]),
  );
  const decisions = { ...brief.decisions };
  const results = { ...(brief.matching?.results ?? {}) };
  const requirements: Requirement[] = [];
  for (const { id: previousId, ...fields } of inputs) {
    const before = previousId ? previous.get(previousId) : undefined;
    const draft = makeRequirement(fields, true);
    const requirement = before && sameRequirement(before, draft) ? before : draft;
    if (before && requirement.id !== before.id) {
      if (decisions[before.id] && !decisions[requirement.id]) {
        decisions[requirement.id] = decisions[before.id]!;
        delete decisions[before.id];
      }
      if (results[before.id] && !results[requirement.id]) {
        results[requirement.id] = results[before.id]!;
        delete results[before.id];
      }
    }
    requirements.push(requirement);
  }
  const updated = await repository.update(account.id, id, {
    extraction: {
      fingerprint: brief.extraction?.fingerprint ?? "",
      at: new Date().toISOString(),
      requirements: uniqueRequirements(requirements),
    },
    decisions,
    ...(brief.matching ? { matching: { ...brief.matching, results } } : {}),
  });
  if (!updated) {
    throw notFound();
  }
  return updated;
}

const levelRank = (level: SkillLevel) => SKILL_LEVELS.indexOf(level);

/**
 * Records the learner's decision on a requirement and writes it through to the skill
 * profile: confirming makes the skill Established, a learning goal makes it Learning, and
 * skipping defers an imported suggestion that still needs review. Skills are never deleted
 * here, because the learner may have edited them since.
 */
export async function decide(
  account: Account,
  id: string,
  requirementId: string,
  input: unknown,
): Promise<{ brief: Brief; skill: Skill | null }> {
  const decision = decisionInputSchema.parse(input);
  const brief = await owned(account, id);
  const requirement = brief.extraction?.requirements.find((entry) => entry.id === requirementId);
  if (!requirement) {
    throw notFound();
  }
  const profile = await skills.list(account.id);
  const existing = findSkill(profile, requirement.skill) ?? null;
  const source: SkillSource = { kind: "brief", briefId: brief.id, requirementId };
  let skill: Skill | null = existing;
  if (decision.kind === "confirm") {
    const owned = await ownedIds(account.id, decision.experienceIds);
    const evidence = decision.experienceIds.filter((entry) => owned.has(entry));
    const fields = {
      level: decision.level,
      status: "established" as const,
      ...(decision.evidenceNote ? { evidenceNote: decision.evidenceNote } : {}),
    };
    skill = existing
      ? await skills.update(account.id, existing.id, {
          ...fields,
          target:
            levelRank(existing.target) < levelRank(decision.level)
              ? decision.level
              : existing.target,
          ...skills.mergeEvidence(existing, evidence, [source]),
        })
      : await skills.create(account.id, {
          name: requirement.skill,
          aliases: [],
          target: decision.level,
          outcome: "",
          evidenceNote: decision.evidenceNote,
          experienceIds: evidence,
          sources: [source],
          ...fields,
        });
  } else if (decision.kind === "learn") {
    const fields = {
      target: decision.target,
      status: "learning" as const,
      ...(decision.outcome ? { outcome: decision.outcome } : {}),
    };
    skill = existing
      ? await skills.update(account.id, existing.id, {
          ...fields,
          ...skills.mergeEvidence(existing, [], [source]),
        })
      : await skills.create(account.id, {
          name: requirement.skill,
          aliases: [],
          level: "unassessed",
          outcome: decision.outcome,
          evidenceNote: "",
          experienceIds: [],
          sources: [source],
          ...fields,
        });
  } else if (existing?.status === "needs_review") {
    skill = await skills.update(account.id, existing.id, { status: "deferred" });
  }
  const recorded: Decision = {
    kind: decision.kind,
    skillId: skill?.id ?? null,
    at: new Date().toISOString(),
  };
  const updated = await repository.update(account.id, id, {
    decisions: { ...brief.decisions, [requirementId]: recorded },
  });
  if (!updated) {
    throw notFound();
  }
  return { brief: updated, skill };
}
