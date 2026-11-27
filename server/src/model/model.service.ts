import type { ModelStatus } from "@llmon/shared";
import { cachedAvailability, inference } from "../platform/inference/provider.js";

/** Whether the configured model answers, checked at most every 30 seconds. */
export async function status(): Promise<ModelStatus> {
  return { available: await cachedAvailability(), model: inference().modelId };
}
