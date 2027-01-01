import { structuredAnswer } from "../platform/inference/answer.js";
import { ModelError, type StructuredRequest } from "../platform/inference/provider.js";
import { assistantProvider } from "./assistant.agent.js";

const STEP_TIMEOUT_MS = 2 * 60 * 1000;
/** An answer that hit the agent's output limit or cannot be read is asked for once more. */
const ATTEMPTS = 2;

/** Asks the assistant's agent for one structured answer, outside any conversation. */
export async function askAssistant(
  request: StructuredRequest,
  signal: AbortSignal,
): Promise<unknown> {
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    const raw = await answer(request, signal);
    if (raw !== null) {
      return raw;
    }
  }
  throw new Error("unreadable");
}

/** One answer, or null when it is incomplete or cannot be read. */
async function answer(request: StructuredRequest, signal: AbortSignal): Promise<unknown | null> {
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
