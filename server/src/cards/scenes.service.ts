import { cardSaveSchema, normaliseIdeas, type SceneJob } from "@llmon/shared";
import { assistantProvider } from "../assistant/assistant.agent.js";
import type { Account } from "../platform/access.js";
import { LlmonError } from "../platform/errors.js";
import { structuredAnswer } from "../platform/inference/answer.js";
import { ModelError } from "../platform/inference/provider.js";
import { modelJobs, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import * as skills from "../skills/skills.repository.js";
import { IDEAS_SCHEMA, ideasMessages } from "./scene.prompt.js";

/**
 * Suggested memory lines for one card, on the model queue: the only way a card reaches the
 * model. The assistant's agent answers, outside any conversation. The ideas live only in the
 * job's result; the one the learner chooses is stored when the card is saved.
 */

const KIND = "card-scene";
const STEP_TIMEOUT_MS = 2 * 60 * 1000;
/** An answer that hit the agent's output limit or cannot be read is asked for once more. */
const ATTEMPTS = 2;
const suggestionsPerAccount = new RateLimiter(60, 60 * 60 * 1000);

const requestSchema = cardSaveSchema.pick({ term: true, description: true, skillId: true });

function toSceneJob(view: JobView<string[]>): SceneJob {
  return {
    id: view.id,
    state: view.state,
    position: view.position,
    startedAt: view.startedAt,
    ideas: view.result,
    error: (view.error as SceneJob["error"]) ?? null,
  };
}

export async function start(account: Account, body: unknown): Promise<SceneJob> {
  const { term, description, skillId } = requestSchema.parse(body);
  const skill = (await skills.list(account.id)).find((entry) => entry.id === skillId);
  const isForeignSkill = skillId !== null && !skill;
  if (isForeignSkill) {
    throw new LlmonError(400, "invalid_input");
  }
  suggestionsPerAccount.attempt(account.id);
  const request = {
    messages: ideasMessages({ term, description, skill: skill?.name ?? null }),
    schema: IDEAS_SCHEMA,
  };
  return toSceneJob(
    modelJobs.start<string[]>(account.id, KIND, async (signal) => {
      for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
        const raw = await answer(request, signal);
        if (raw !== null) {
          return normaliseIdeas(raw, `${term} ${description}`);
        }
      }
      throw new Error("unreadable");
    }),
  );
}

/** One answer, or null when it is incomplete or cannot be read. */
async function answer(
  request: Parameters<typeof structuredAnswer>[0],
  signal: AbortSignal,
): Promise<unknown | null> {
  try {
    return await structuredAnswer(
      request,
      AbortSignal.any([signal, AbortSignal.timeout(STEP_TIMEOUT_MS)]),
      assistantProvider(),
    );
  } catch (error) {
    const isIncomplete = error instanceof ModelError && error.code === "truncated";
    if (isIncomplete) {
      return null;
    }
    throw error;
  }
}

export async function job(account: Account, id: string): Promise<SceneJob> {
  return toSceneJob(modelJobs.get<string[]>(account.id, KIND, id));
}

export async function cancel(account: Account, id: string): Promise<{ id: string }> {
  return modelJobs.cancel(account.id, KIND, id);
}
