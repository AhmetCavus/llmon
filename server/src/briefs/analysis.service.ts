import {
  briefFingerprint,
  combineResults,
  exactMatches,
  filterSkills,
  requirementsToJudge,
  sortExperience,
  uniqueRequirements,
  validateJudgement,
  withoutMissingCites,
  type Brief,
  type BriefJob,
  type MatchResult,
} from "@llmon/shared";
import * as experience from "../experience/experience.repository.js";
import type { Account } from "../platform/access.js";
import { notFound } from "../platform/errors.js";
import { structuredAnswer } from "../platform/inference/answer.js";
import { modelJobs, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import { profileChangedAt } from "../profile/profileState.repository.js";
import * as skills from "../skills/skills.repository.js";
import * as repository from "./briefs.repository.js";
import { EXTRACTION_SCHEMA, extractionMessages, normaliseExtraction } from "./extraction.prompt.js";
import { JUDGEMENT_SCHEMA, judgementInput } from "./judgement.prompt.js";

/**
 * Analysing a brief: model call 1 extracts its requirements (skipped while the brief's
 * fingerprint is unchanged), code finds exact matches, model call 2 judges the remaining
 * undecided requirements, and the shared rules validate the answer. Results are saved only
 * when every step succeeded, so a failed analysis leaves the brief as it was.
 */

const KIND = "brief";
const STEPS = 2;

/** One step may take this long on a slow model; the job timeout is the outer limit. */
const STEP_TIMEOUT_MS = 15 * 60 * 1000;

const analysesPerAccount = new RateLimiter(30, 60 * 60 * 1000);

type Result = { briefId: string };

function toBriefJob(view: JobView<Result>, briefId: string): BriefJob {
  return {
    id: view.id,
    briefId,
    state: view.state,
    position: view.position,
    step: view.progress.part,
    steps: STEPS,
    startedAt: view.startedAt,
    error: (view.error as BriefJob["error"]) ?? null,
  };
}

/** Thrown for an answer the shared rules cannot use; the queue reports it as unreadable. */
const unreadable = () => new Error("unreadable");

async function analyse(
  ownerId: string,
  briefId: string,
  signal: AbortSignal,
  progress: (step: number) => void,
): Promise<Result> {
  const brief = await repository.find(ownerId, briefId);
  if (!brief) {
    throw unreadable();
  }
  const fingerprint = briefFingerprint(brief.title, brief.description);
  let extraction = brief.extraction;
  if (!extraction || extraction.fingerprint !== fingerprint) {
    progress(1);
    const raw = await structuredAnswer(
      { messages: extractionMessages(brief.title, brief.description), schema: EXTRACTION_SCHEMA },
      AbortSignal.any([signal, AbortSignal.timeout(STEP_TIMEOUT_MS)]),
    );
    if (raw === null) {
      throw unreadable();
    }
    // Requirements the learner added or changed survive re-extraction.
    const edited = (extraction?.requirements ?? []).filter((requirement) => requirement.edited);
    extraction = {
      fingerprint,
      at: new Date().toISOString(),
      requirements: uniqueRequirements([...edited, ...normaliseExtraction(raw)]),
    };
  }
  progress(2);
  const [entries, profile, changedAt] = await Promise.all([
    experience.list(ownerId),
    skills.list(ownerId),
    profileChangedAt(ownerId),
  ]);
  const sortedEntries = sortExperience(entries);
  const evidenceSkills = filterSkills(profile, "all").filter(
    (skill) => skill.status !== "deferred",
  );
  const exact = exactMatches(extraction.requirements, evidenceSkills);
  const toJudge = requirementsToJudge(extraction.requirements, brief.decisions, exact);
  let judged = new Map<string, MatchResult>();
  if (toJudge.length > 0) {
    const input = judgementInput(toJudge, sortedEntries, evidenceSkills);
    const raw = await structuredAnswer(
      { messages: input.messages, schema: JUDGEMENT_SCHEMA },
      AbortSignal.any([signal, AbortSignal.timeout(STEP_TIMEOUT_MS)]),
    );
    if (raw === null) {
      throw unreadable();
    }
    judged = validateJudgement(raw, toJudge, input.labels);
  }
  // Earlier results of decided requirements stay, minus citations of deleted entries.
  const existing = new Set([
    ...entries.map((entry) => entry.id),
    ...profile.map((skill) => skill.id),
  ]);
  const previous = Object.fromEntries(
    Object.entries(brief.matching?.results ?? {}).map(([id, result]) => [
      id,
      withoutMissingCites(result, existing),
    ]),
  );
  signal.throwIfAborted();
  const matching: NonNullable<Brief["matching"]> = {
    at: new Date().toISOString(),
    profileChangedAt: changedAt,
    results: combineResults(extraction.requirements, exact, judged, previous),
  };
  await repository.update(ownerId, briefId, { extraction, matching });
  return { briefId };
}

/** The brief each job analyses, so a queued job can name it. Old entries are dropped. */
const jobBriefs = new Map<string, string>();

/** Queues the analysis; a second brief action of the same learner replaces an earlier one. */
export function startAnalysis(account: Account, briefId: string): BriefJob {
  analysesPerAccount.attempt(account.id);
  const view = modelJobs.start<Result>(account.id, KIND, (signal, progress) =>
    analyse(account.id, briefId, signal, (step) =>
      progress({ found: 0, part: step, parts: STEPS }),
    ),
  );
  if (jobBriefs.size > 5000) {
    jobBriefs.delete(jobBriefs.keys().next().value!);
  }
  jobBriefs.set(view.id, briefId);
  return toBriefJob(view, briefId);
}

export async function start(account: Account, briefId: string): Promise<BriefJob> {
  if (!(await repository.find(account.id, briefId))) {
    throw notFound();
  }
  return startAnalysis(account, briefId);
}

export async function job(account: Account, id: string): Promise<BriefJob> {
  const view = modelJobs.get<Result>(account.id, KIND, id);
  const briefId = view.result?.briefId ?? jobBriefs.get(id);
  if (!briefId) {
    throw notFound();
  }
  return toBriefJob(view, briefId);
}

export async function cancel(account: Account, id: string): Promise<{ id: string }> {
  return modelJobs.cancel(account.id, KIND, id);
}
