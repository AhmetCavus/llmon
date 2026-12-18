import {
  knowledgeSuggestRequestSchema,
  normaliseKnowledge,
  type KnowledgeJob,
  type KnowledgeSuggestion,
} from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError } from "../platform/errors.js";
import { structuredAnswer } from "../platform/inference/answer.js";
import { cachedAvailability } from "../platform/inference/provider.js";
import { modelJobs, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import * as skills from "../skills/skills.repository.js";
import { KNOWLEDGE_SCHEMA, knowledgeMessages } from "./knowledge.prompt.js";
import * as repository from "./knowledge.repository.js";

/**
 * Suggested knowledge for a skill, on the model queue. The suggestions live only in the job's
 * result; those the learner accepts are stored when the skill is saved.
 */

const KIND = "knowledge";
const STEP_TIMEOUT_MS = 10 * 60 * 1000;
const suggestionsPerAccount = new RateLimiter(30, 60 * 60 * 1000);

function toKnowledgeJob(view: JobView<KnowledgeSuggestion[]>): KnowledgeJob {
  return {
    id: view.id,
    state: view.state,
    position: view.position,
    startedAt: view.startedAt,
    suggestions: view.result,
    error: (view.error as KnowledgeJob["error"]) ?? null,
  };
}

export async function start(account: Account, body: unknown): Promise<KnowledgeJob> {
  const input = knowledgeSuggestRequestSchema.parse(body);
  if (!(await cachedAvailability())) {
    throw new LlmonError(409, "model_unavailable");
  }
  suggestionsPerAccount.attempt(account.id);
  return toKnowledgeJob(
    modelJobs.start<KnowledgeSuggestion[]>(account.id, KIND, async (signal) => {
      const raw = await structuredAnswer(
        { messages: knowledgeMessages(input), schema: KNOWLEDGE_SCHEMA },
        AbortSignal.any([signal, AbortSignal.timeout(STEP_TIMEOUT_MS)]),
      );
      if (raw === null) {
        throw new Error("unreadable");
      }
      return normaliseKnowledge(raw, {
        skill: input,
        linked: input.linked,
        items: await repository.list(account.id),
        skills: await skills.list(account.id),
      });
    }),
  );
}

export async function job(account: Account, id: string): Promise<KnowledgeJob> {
  return toKnowledgeJob(modelJobs.get<KnowledgeSuggestion[]>(account.id, KIND, id));
}

export async function cancel(account: Account, id: string): Promise<{ id: string }> {
  return modelJobs.cancel(account.id, KIND, id);
}
