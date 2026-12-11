import {
  linkRequirements,
  mergeRoleSources,
  roleDraftRequestSchema,
  withSuggestedLinks,
  type DraftSource,
  type RoleDraft,
  type RoleJob,
} from "@llmon/shared";
import * as briefs from "../briefs/briefs.repository.js";
import {
  extractionMessages,
  EXTRACTION_SCHEMA,
  normaliseExtraction,
} from "../briefs/extraction.prompt.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import { structuredAnswer } from "../platform/inference/answer.js";
import { cachedAvailability } from "../platform/inference/provider.js";
import { modelJobs, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import * as skills from "../skills/skills.repository.js";
import { LINK_SCHEMA, linkInput, normaliseLinks } from "./link.prompt.js";
import { normaliseRole, ROLE_SCHEMA, roleMessages } from "./role.prompt.js";

/**
 * Drafting a role's requirements: step 1 gathers them (from the model's knowledge, or from
 * each pasted text with the brief extraction prompt and from the stored extraction of each
 * brief), step 2 merges the sources by the shared rules, and step 3 links them to the
 * learner's skills: exact names in code, then the model's suggestions for the rest. The draft
 * lives only in the job's result; nothing is stored before the learner saves the review.
 * The server never searches the web or fetches a link for a draft.
 */

const KIND = "role";
const STEPS = 3;

/** One step may take this long on a slow model; the job timeout is the outer limit. */
const STEP_TIMEOUT_MS = 15 * 60 * 1000;

const draftsPerAccount = new RateLimiter(20, 60 * 60 * 1000);

/** Thrown for an answer the rules cannot use; the queue reports it as unreadable. */
const unreadable = () => new Error("unreadable");

function toRoleJob(view: JobView<RoleDraft>): RoleJob {
  return {
    id: view.id,
    state: view.state,
    position: view.position,
    step: view.progress.part,
    steps: STEPS,
    startedAt: view.startedAt,
    draft: view.result,
    error: (view.error as RoleJob["error"]) ?? null,
  };
}

type DraftInput = {
  name: string;
  seniority: string;
  focus: string;
  texts: string[];
  briefSources: DraftSource[];
};

async function draft(
  ownerId: string,
  input: DraftInput,
  signal: AbortSignal,
  progress: (step: number, found: number) => void,
): Promise<RoleDraft> {
  const ask = (request: Parameters<typeof structuredAnswer>[0]) =>
    structuredAnswer(request, AbortSignal.any([signal, AbortSignal.timeout(STEP_TIMEOUT_MS)]));

  progress(1, 0);
  const fromSources = input.texts.length > 0 || input.briefSources.length > 0;
  let requirements;
  if (!fromSources) {
    const raw = await ask({ messages: roleMessages(input), schema: ROLE_SCHEMA });
    if (raw === null) {
      throw unreadable();
    }
    requirements = normaliseRole(raw);
    progress(2, requirements.length);
  } else {
    const sources: DraftSource[] = [];
    for (const text of input.texts) {
      const raw = await ask({
        messages: extractionMessages(input.name, text),
        schema: EXTRACTION_SCHEMA,
      });
      if (raw === null) {
        throw unreadable();
      }
      sources.push({ origin: "text", requirements: normaliseExtraction(raw) });
      progress(
        1,
        sources.reduce((sum, source) => sum + source.requirements.length, 0),
      );
    }
    sources.push(...input.briefSources);
    progress(2, 0);
    requirements = mergeRoleSources(sources);
  }

  progress(3, requirements.length);
  const profile = await skills.list(ownerId);
  let linked = linkRequirements(requirements, profile);
  const open = linked.filter((requirement) => !requirement.skillId);
  const linkedIds = new Set(linked.map((requirement) => requirement.skillId).filter(Boolean));
  const candidates = profile.filter((skill) => !linkedIds.has(skill.id));
  if (open.length > 0 && candidates.length > 0) {
    const { messages, labels } = linkInput(open, candidates);
    const raw = await ask({ messages, schema: LINK_SCHEMA });
    // Suggestions are optional: an unreadable answer leaves the requirements unlinked.
    if (raw !== null) {
      linked = withSuggestedLinks(
        linked,
        normaliseLinks(raw, labels),
        new Set(candidates.map((skill) => skill.id)),
      );
    }
  }
  signal.throwIfAborted();
  return {
    requirements: linked,
    sourceCount: fromSources ? input.texts.length + input.briefSources.length : 0,
  };
}

/** The extracted requirements of the learner's briefs; a brief never analysed is refused. */
async function briefSources(ownerId: string, ids: readonly string[]): Promise<DraftSource[]> {
  const sources: DraftSource[] = [];
  for (const id of ids) {
    const brief = await briefs.find(ownerId, id);
    if (!brief) {
      throw notFound();
    }
    if (!brief.extraction) {
      throw new LlmonError(400, "brief_not_analysed", { briefId: brief.id });
    }
    sources.push({ origin: "brief", requirements: brief.extraction.requirements });
  }
  return sources;
}

/** Queues a draft; a second draft of the same learner replaces an earlier one. */
export async function start(account: Account, body: unknown): Promise<RoleJob> {
  const input = roleDraftRequestSchema.parse(body);
  const fromBriefs = await briefSources(account.id, input.briefIds);
  if (!(await cachedAvailability())) {
    throw new LlmonError(409, "model_unavailable");
  }
  draftsPerAccount.attempt(account.id);
  return toRoleJob(
    modelJobs.start<RoleDraft>(account.id, KIND, (signal, progress) =>
      draft(account.id, { ...input, briefSources: fromBriefs }, signal, (step, found) =>
        progress({ found, part: step, parts: STEPS }),
      ),
    ),
  );
}

export async function job(account: Account, id: string): Promise<RoleJob> {
  return toRoleJob(modelJobs.get<RoleDraft>(account.id, KIND, id));
}

export async function cancel(account: Account, id: string): Promise<{ id: string }> {
  return modelJobs.cancel(account.id, KIND, id);
}
