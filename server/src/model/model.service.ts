import type { ModelStatus } from "@llmon/shared";
import { assistantAvailable } from "../assistant/assistant.agent.js";
import { cachedAvailability, inference } from "../platform/inference/provider.js";

/** Whether the configured model and the assistant answer, each checked at most every 30 seconds. */
export async function status(): Promise<ModelStatus> {
  const [available, assistant] = await Promise.all([cachedAvailability(), assistantAvailable()]);
  return { available, model: inference().modelId, assistant };
}
