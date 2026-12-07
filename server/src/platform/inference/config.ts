import { createAgentProvider } from "./agent.js";
import { ClaudeProvider } from "./claude.js";
import { createLocalProvider } from "./local.js";
import { OpenAIChatProvider } from "./openaiChat.js";
import { ModelError, type InferenceProvider } from "./provider.js";

export const LLM_PROVIDERS = ["openai", "local", "claude", "agent"] as const;
/** The connection in Yappai Host that reads CVs and briefs and writes plans with LLM_PROVIDER=agent. */
export const READER_AGENT = "reader";
export const LOCAL_PROTOCOLS = ["ollama", "openai-compatible"] as const;

export type InferenceSettings =
  | { provider: "agent" }
  | { provider: "openai"; model: string; apiKey: string; maxOutputTokens?: number }
  | { provider: "claude"; model: string; apiKey: string; maxOutputTokens: number }
  | {
      provider: "local";
      protocol: "ollama";
      baseUrl: string;
      model: string;
      apiKey?: string;
      keepAlive: string;
    }
  | {
      provider: "local";
      protocol: "openai-compatible";
      baseUrl: string;
      model: string;
      apiKey?: string;
      maxOutputTokens?: number;
    };

/** Room Claude gets for an answer, thinking included, unless LLM_MAX_OUTPUT_TOKENS says otherwise. */
export const CLAUDE_DEFAULT_OUTPUT_TOKENS = 32_000;

const value = (env: NodeJS.ProcessEnv, name: string) => env[name]?.trim() || undefined;

function isHttpUrl(text: string): boolean {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Reads the model settings. Without LLM_PROVIDER, llmon uses the Ollama server from OLLAMA_*.
 * llmon has no default model: the operator names one in LLM_MODEL or OLLAMA_MODEL. Problems name settings only, never their values, so they are safe to log.
 */
export function inferenceSettings(env: NodeJS.ProcessEnv): {
  settings: InferenceSettings | null;
  problems: string[];
} {
  const problems: string[] = [];
  const provider = value(env, "LLM_PROVIDER") ?? "local";
  const model = value(env, "LLM_MODEL");
  const maxText = value(env, "LLM_MAX_OUTPUT_TOKENS");
  const maxOutputTokens = maxText === undefined ? undefined : Number(maxText);
  if (
    maxOutputTokens !== undefined &&
    !(Number.isInteger(maxOutputTokens) && maxOutputTokens > 0)
  ) {
    problems.push("LLM_MAX_OUTPUT_TOKENS must be a positive whole number");
  }
  const limit = problems.length === 0 ? maxOutputTokens : undefined;

  if (!(LLM_PROVIDERS as readonly string[]).includes(provider)) {
    problems.push(`LLM_PROVIDER must be one of ${LLM_PROVIDERS.join(", ")}`);
    return { settings: null, problems };
  }

  if (provider === "agent") {
    // Model, address and limits are the agent's own, set in Yappai Host.
    return { settings: { provider }, problems };
  }

  if (provider === "openai" || provider === "claude") {
    const keyName = provider === "openai" ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY";
    const apiKey = value(env, keyName);
    if (!model) {
      problems.push(`LLM_MODEL is required for LLM_PROVIDER=${provider}`);
    }
    if (!apiKey) {
      problems.push(`${keyName} is required for LLM_PROVIDER=${provider}`);
    }
    if (!model || !apiKey || problems.length > 0) {
      return { settings: null, problems };
    }
    return {
      settings:
        provider === "openai"
          ? { provider, model, apiKey, ...(limit ? { maxOutputTokens: limit } : {}) }
          : { provider, model, apiKey, maxOutputTokens: limit ?? CLAUDE_DEFAULT_OUTPUT_TOKENS },
      problems,
    };
  }

  const protocol = (value(env, "LLM_LOCAL_PROTOCOL") ??
    "ollama") as (typeof LOCAL_PROTOCOLS)[number];
  if (!(LOCAL_PROTOCOLS as readonly string[]).includes(protocol)) {
    problems.push(`LLM_LOCAL_PROTOCOL must be one of ${LOCAL_PROTOCOLS.join(", ")}`);
    return { settings: null, problems };
  }
  const apiKey = value(env, "LLM_API_KEY");
  if (protocol === "ollama") {
    const baseUrl =
      value(env, "LLM_BASE_URL") ?? value(env, "OLLAMA_URL") ?? "http://127.0.0.1:11434";
    if (!isHttpUrl(baseUrl)) {
      problems.push("LLM_BASE_URL (or OLLAMA_URL) must be an http or https address");
      return { settings: null, problems };
    }
    const ollamaModel = model ?? value(env, "OLLAMA_MODEL");
    if (!ollamaModel) {
      problems.push("LLM_MODEL (or OLLAMA_MODEL) must name the model to use");
      return { settings: null, problems };
    }
    return {
      settings: {
        provider: "local",
        protocol,
        baseUrl,
        model: ollamaModel,
        keepAlive: value(env, "OLLAMA_KEEP_ALIVE") ?? "30m",
        ...(apiKey ? { apiKey } : {}),
      },
      problems,
    };
  }
  const baseUrl = value(env, "LLM_BASE_URL");
  if (!baseUrl || !isHttpUrl(baseUrl)) {
    problems.push(
      "LLM_BASE_URL must be the server's http address, ending in /v1, for LLM_LOCAL_PROTOCOL=openai-compatible",
    );
  }
  if (!model) {
    problems.push("LLM_MODEL is required for LLM_LOCAL_PROTOCOL=openai-compatible");
  }
  if (!baseUrl || !model || problems.length > 0) {
    return { settings: null, problems };
  }
  return {
    settings: {
      provider: "local",
      protocol,
      baseUrl,
      model,
      ...(apiKey ? { apiKey } : {}),
      ...(limit ? { maxOutputTokens: limit } : {}),
    },
    problems,
  };
}

/** Builds the configured provider; `fetch` is for tests. */
export function createInferenceProvider(
  settings: InferenceSettings,
  overrides: { fetch?: typeof fetch; maxRetries?: number } = {},
): InferenceProvider {
  switch (settings.provider) {
    case "agent":
      return createAgentProvider(READER_AGENT);
    case "openai":
      return new OpenAIChatProvider({
        label: "OpenAI",
        model: settings.model,
        apiKey: settings.apiKey,
        keySetting: "OPENAI_API_KEY",
        ...(settings.maxOutputTokens ? { maxOutputTokens: settings.maxOutputTokens } : {}),
        ...overrides,
      });
    case "claude":
      return new ClaudeProvider({
        model: settings.model,
        apiKey: settings.apiKey,
        maxOutputTokens: settings.maxOutputTokens,
        ...overrides,
      });
    case "local":
      return createLocalProvider(settings, overrides);
  }
}

/** Where the model runs, for the startup log: no keys. */
export function describeSettings(settings: InferenceSettings): string {
  switch (settings.provider) {
    case "agent":
      return `agent "${READER_AGENT}" in Yappai Host`;
    case "openai":
      return `openai (${settings.model})`;
    case "claude":
      return `claude (${settings.model})`;
    case "local":
      return `local ${settings.protocol} at ${new URL(settings.baseUrl).host} (${settings.model})`;
  }
}

/**
 * Stands in when the settings are incomplete, so the API still starts and every feature
 * without the model keeps working. It reports itself unavailable and names the settings.
 */
export function unconfiguredProvider(problems: readonly string[]): InferenceProvider {
  const hint = `Configure the model in .env: ${problems.join("; ")}.`;
  return {
    modelId: "",
    modelAvailable: async () => false,
    async *streamStructured() {
      throw new ModelError("unreachable", hint);
    },
  };
}
