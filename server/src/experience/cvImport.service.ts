import {
  cvImportApplySchema,
  cvImportRequestSchema,
  EXPERIENCE_LIMITS,
  findSkill,
  SKILL_LIMITS,
  skillKey,
  skillKeys,
  type CvImportApplied,
  type CvImportJob,
  type CvSuggestions,
} from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError } from "../platform/errors.js";
import { modelJobs, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import { touchProfile } from "../profile/profileState.repository.js";
import * as skills from "../skills/skills.repository.js";
import { readCv } from "./cvImport.reader.js";
import * as repository from "./experience.repository.js";

const KIND = "cv";

function toCvJob(view: JobView<CvSuggestions>): CvImportJob {
  return {
    id: view.id,
    state: view.state,
    position: view.position,
    found: view.result ? view.result.experience.length : view.progress.found,
    part: view.progress.part,
    parts: view.progress.parts,
    startedAt: view.startedAt,
    suggestions: view.result,
    error: (view.error as CvImportJob["error"]) ?? null,
  };
}

const importsPerAccount = new RateLimiter(20, 60 * 60 * 1000);

export async function start(account: Account, input: unknown): Promise<CvImportJob> {
  const { text } = cvImportRequestSchema.parse(input);
  importsPerAccount.attempt(account.id);
  return toCvJob(
    modelJobs.start(account.id, KIND, (signal, progress) => readCv(text, signal, progress)),
  );
}

export async function job(account: Account, id: string): Promise<CvImportJob> {
  return toCvJob(modelJobs.get<CvSuggestions>(account.id, KIND, id));
}

export async function cancel(account: Account, id: string): Promise<{ id: string }> {
  return modelJobs.cancel(account.id, KIND, id);
}

/**
 * Saves the reviewed selection and nothing else. New skills start as Needs review and
 * Unassessed with the CV as source; skills already in the profile (by name or alias) gain
 * the new entries as evidence instead of being added twice.
 */
export async function apply(account: Account, input: unknown): Promise<CvImportApplied> {
  const selection = cvImportApplySchema.parse(input);
  const existingCount = await repository.count(account.id);
  if (existingCount + selection.experience.length > EXPERIENCE_LIMITS.entries) {
    throw new LlmonError(409, "experience_limit");
  }
  const profile = await skills.list(account.id);
  const newNames = new Map<string, string>();
  for (const { name } of selection.skills) {
    const key = skillKey(name);
    if (key && !findSkill(profile, name) && !newNames.has(key)) {
      newNames.set(key, name);
    }
  }
  if (profile.length + newNames.size > SKILL_LIMITS.skills) {
    throw new LlmonError(409, "skill_limit");
  }
  const references = repository.skillReferences(profile);
  const created = await repository.createMany(
    account.id,
    selection.experience.map((entry) => ({
      ...entry,
      skills: references(entry.skills),
      source: "cv" as const,
    })),
  );
  /** The new entries that name a skill, as evidence for it. */
  const evidenceFor = (name: string) => {
    const existing = findSkill(profile, name);
    const keys = new Set(existing ? skillKeys(existing) : [skillKey(name)]);
    return created
      .filter((entry) => entry.skills.some((skill) => keys.has(skillKey(skill))))
      .map((entry) => entry.id);
  };
  let updated = 0;
  const touched = new Set<string>();
  for (const { name } of selection.skills) {
    const existing = findSkill(profile, name);
    if (!existing || touched.has(existing.id)) {
      continue;
    }
    touched.add(existing.id);
    const merged = skills.mergeEvidence(existing, evidenceFor(name), [{ kind: "cv" }]);
    await skills.update(account.id, existing.id, merged);
    updated += 1;
  }
  for (const name of newNames.values()) {
    const added = await skills.create(account.id, {
      name,
      aliases: [],
      level: "unassessed",
      target: "independent",
      status: "needs_review",
      outcome: "",
      evidenceNote: "",
      experienceIds: evidenceFor(name),
      sources: [{ kind: "cv" }],
    });
    await repository.linkImportedSkill(account.id, added);
  }
  if (created.length > 0 || updated > 0 || newNames.size > 0) {
    await touchProfile(account.id);
  }
  return { experience: created.length, added: newNames.size, updated };
}
