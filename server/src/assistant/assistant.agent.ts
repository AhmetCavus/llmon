import { createAgentProvider } from "../platform/inference/agent.js";
import { guardRunaway, type InferenceProvider } from "../platform/inference/provider.js";

/** The name under which Yappai Host connects the assistant's agent to llmon. */
const agent = createAgentProvider("assistant");

let active = guardRunaway(agent);

/** Tests pass their own provider; without one, the agent answers again. */
export function useAssistantProvider(provider: InferenceProvider = agent): void {
  active = guardRunaway(provider);
}

export const assistantProvider = (): InferenceProvider => active;

let availability: { provider: InferenceProvider; at: number; available: boolean } | null = null;

/** Whether the assistant's agent answers, checked at most every 30 seconds. */
export async function assistantAvailable(now = Date.now()): Promise<boolean> {
  const provider = active;
  if (availability && availability.provider === provider && now - availability.at < 30_000) {
    return availability.available;
  }
  const available = await provider.modelAvailable(AbortSignal.timeout(5000));
  availability = { provider, at: now, available };
  return available;
}
