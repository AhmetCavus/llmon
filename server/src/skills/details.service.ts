import { skillDetailsRequestSchema, type SkillDetails, type SkillDetailsJob } from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError } from "../platform/errors.js";
import { structuredAnswer } from "../platform/inference/answer.js";
import { cachedAvailability } from "../platform/inference/provider.js";
import { modelJobs, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import { DETAILS_SCHEMA, detailsMessages, normaliseSkillDetails } from "./details.prompt.js";

/**
 * Suggested details for a skill, on the model queue. The suggestion lives only in the job's
 * result; the skill dialog applies the parts the learner accepts, and the normal skill save
 * stores them. The skill need not exist yet, so this also works while adding one.
 */

const KIND = "skill-details";
const STEP_TIMEOUT_MS = 10 * 60 * 1000;
const detailsPerAccount = new RateLimiter(30, 60 * 60 * 1000);

function toDetailsJob(view: JobView<SkillDetails>): SkillDetailsJob {
  return {
    id: view.id,
    state: view.state,
    position: view.position,
    startedAt: view.startedAt,
    details: view.result,
    error: (view.error as SkillDetailsJob["error"]) ?? null,
  };
}

export async function start(account: Account, body: unknown): Promise<SkillDetailsJob> {
  const input = skillDetailsRequestSchema.parse(body);
  if (!(await cachedAvailability())) {
    throw new LlmonError(409, "model_unavailable");
  }
  detailsPerAccount.attempt(account.id);
  return toDetailsJob(
    modelJobs.start<SkillDetails>(account.id, KIND, async (signal) => {
      const raw = await structuredAnswer(
        { messages: detailsMessages(input), schema: DETAILS_SCHEMA },
        AbortSignal.any([signal, AbortSignal.timeout(STEP_TIMEOUT_MS)]),
      );
      if (raw === null) {
        throw new Error("unreadable");
      }
      return normaliseSkillDetails(raw, input.name);
    }),
  );
}

export async function job(account: Account, id: string): Promise<SkillDetailsJob> {
  return toDetailsJob(modelJobs.get<SkillDetails>(account.id, KIND, id));
}

export async function cancel(account: Account, id: string): Promise<{ id: string }> {
  return modelJobs.cancel(account.id, KIND, id);
}
