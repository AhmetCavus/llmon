import {
  ASSISTANT_LIMITS,
  PLAN_LIMITS,
  SKILL_LIMITS,
  SKILL_STATUSES,
  assistantRequestSchema,
  cleanLine,
  cleanText,
  findSkill,
  type AssistantAction,
  type AssistantAnswer,
  type AssistantJob,
  type AssistantRequest,
  type NavigationTarget,
  type SkillStatus,
} from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { ModelError } from "../platform/inference/provider.js";
import { modelJobs, type JobProgress, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import { assistantProvider } from "./assistant.agent.js";
import { buildContext, type AssistantContext } from "./assistant.context.js";
import { answerSchema, assistantMessages, targetsFor } from "./assistant.prompt.js";

// Talking means many short requests.
const questionsPerAccount = new RateLimiter(120, 60 * 60 * 1000);
const ANSWER_TIMEOUT_MS = 4 * 60 * 1000;
/** One conversation per learner; a new question replaces an unanswered one. */
const KIND = "assistant";

/**
 * The value of the top-level "reply" field as far as it has been written, so the page can
 * show it while the model is still working. Partial escapes at the end are left out.
 */
export function partialReply(json: string): string {
  const start = /"reply"\s*:\s*"/.exec(json);
  if (!start) {
    return "";
  }
  let text = "";
  for (let index = start.index + start[0].length; index < json.length; index += 1) {
    const character = json[index]!;
    if (character === '"') {
      break;
    }
    if (character !== "\\") {
      text += character;
      continue;
    }
    const next = json[index + 1];
    if (next === undefined) {
      break;
    }
    if (next === "u") {
      const hex = json.slice(index + 2, index + 6);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) {
        break;
      }
      text += String.fromCharCode(parseInt(hex, 16));
      index += 5;
      continue;
    }
    text += { n: "\n", t: " ", r: "", b: "", f: "" }[next] ?? next;
    index += 1;
  }
  return text;
}

const asStatus = (value: unknown): SkillStatus | null =>
  (SKILL_STATUSES as readonly unknown[]).includes(value) ? (value as SkillStatus) : null;

const names = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.map((entry) => cleanLine(entry, SKILL_LIMITS.name)).filter(Boolean)
    : [];

/**
 * Turns the model's JSON into an answer the page can act on. Model output is untrusted:
 * skills are matched by name against the learner's own, a plan only opens for a learning
 * goal, and only an open session of this week can be completed.
 */
export function normaliseAnswer(
  raw: unknown,
  request: AssistantRequest,
  context: Pick<AssistantContext, "skills" | "sessions">,
  targets: readonly NavigationTarget[],
): AssistantAnswer | null {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const reply = cleanText(data.reply, ASSISTANT_LIMITS.reply);
  const offered = new Set<string>(request.services);
  const kind = typeof data.action === "string" ? data.action : "none";
  let action: AssistantAction = { kind: "none" };

  if (kind === "navigate" && targets.includes(data.target as NavigationTarget)) {
    action = { kind: "navigate", target: data.target as NavigationTarget };
  } else if (kind === "add_skill" && offered.has(kind)) {
    const name = cleanLine(data.name, SKILL_LIMITS.name);
    if (name) {
      action = { kind, name, status: asStatus(data.status) ?? "learning" };
    }
  } else if (kind === "set_skill_status" && offered.has(kind)) {
    const status = asStatus(data.status);
    const skillIds = [
      ...new Set(
        names(data.skills)
          .map((name) => findSkill(context.skills, name)?.id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    if (status && skillIds.length > 0) {
      action = { kind, skillIds, status };
    }
  } else if (kind === "build_plan" && offered.has(kind)) {
    const goal = names(data.skills)
      .map((name) => findSkill(context.skills, name))
      .find((skill) => skill?.status === "learning");
    if (goal) {
      action = { kind, skillId: goal.id };
    }
  } else if (kind === "revise_plan" && offered.has(kind)) {
    const feedback = cleanLine(data.feedback, PLAN_LIMITS.feedback);
    if (feedback) {
      action = { kind, feedback };
    }
  } else if (kind === "complete_session" && offered.has(kind)) {
    const id = cleanLine(data.session, 40);
    const session = context.sessions.find((entry) => entry.id === id && !entry.done);
    if (session) {
      action = { kind, sessionId: session.id };
    }
  }
  if (!reply && action.kind === "none") {
    return null;
  }
  return { reply, action };
}

/** The model step for a request whose context has been read. */
export async function respond(
  request: AssistantRequest,
  context: AssistantContext,
  signal: AbortSignal,
  progress: (update: JobProgress) => void,
): Promise<AssistantAnswer> {
  const targets = targetsFor();
  let output = "";
  let shown = "";
  try {
    for await (const delta of assistantProvider().streamStructured(
      {
        messages: assistantMessages(request, context, targets),
        schema: answerSchema(request.services, targets),
      },
      AbortSignal.any([signal, AbortSignal.timeout(ANSWER_TIMEOUT_MS)]),
    )) {
      output += delta;
      const reply = partialReply(output);
      if (reply !== shown) {
        shown = reply;
        progress({ found: 0, part: 0, parts: 1, text: reply });
      }
    }
  } catch (error) {
    // A model stuck after its last field usually has everything that matters.
    if (!(error instanceof ModelError && error.code === "repetition")) {
      throw error;
    }
    output = `${output.trimEnd().replace(/,$/, "")}}`;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(output);
  } catch {
    throw new Error("unreadable");
  }
  const result = normaliseAnswer(raw, request, context, targets);
  if (!result) {
    throw new Error("unreadable");
  }
  return result;
}

function toJob(view: JobView<AssistantAnswer>): AssistantJob {
  return {
    id: view.id,
    state: view.state,
    position: view.position,
    startedAt: view.startedAt,
    partial: view.progress.text ?? "",
    answer: view.result,
    error: view.error,
  };
}

export async function ask(account: Account, input: unknown): Promise<AssistantJob> {
  const request = assistantRequestSchema.parse(input);
  questionsPerAccount.attempt(account.id);
  return toJob(
    modelJobs.start(account.id, KIND, async (signal, progress) =>
      respond(request, await buildContext(account, request), signal, progress),
    ),
  );
}

export async function job(account: Account, id: string): Promise<AssistantJob> {
  return toJob(modelJobs.get<AssistantAnswer>(account.id, KIND, id));
}

export async function cancel(account: Account, id: string) {
  return modelJobs.cancel(account.id, KIND, id);
}
