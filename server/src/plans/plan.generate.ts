import {
  mergePlanAnswers,
  planProblems,
  readPlanAnswer,
  type NormalisedPlan,
  type PlanProblem,
  type PlanWording,
} from "@llmon/shared";
import { structuredAnswer } from "../platform/inference/answer.js";
import { rethrowIfAborted } from "../platform/inference/provider.js";
import type { JobProgress } from "../platform/modelJobs.js";
import {
  PLAN_SCHEMA,
  planMessages,
  revisionMessages,
  type PlanPromptInput,
} from "./plan.prompt.js";

/**
 * The model step of a plan, without any data access: the plans service passes the learner's
 * data, the evaluation script passes fixtures, so both run exactly this code.
 *
 * One call words the sessions. Code checks each session; when any fails, one more call asks
 * the model to revise the plan, naming the problems. Each slot then takes the first passing
 * version (revised, then original), else the template's wording.
 */

export type GenerateInput = PlanPromptInput & { template: readonly PlanWording[] };

export type GeneratedPlan = {
  plan: NormalisedPlan;
  /** Whether a revision was asked for. */
  revised: boolean;
  /** Failing sessions of the first answer and, after a revision, of the revised one. */
  firstProblems: { session: number; problems: PlanProblem[] }[];
  revisedProblems: { session: number; problems: PlanProblem[] }[] | null;
};

export async function generatePlan(
  input: GenerateInput,
  signal: AbortSignal,
  progress: (update: JobProgress) => void = () => {},
): Promise<GeneratedPlan> {
  const { template } = input;
  const messages = planMessages(input);
  progress({ found: 0, part: 1, parts: 2 });
  const raw = await structuredAnswer({ messages, schema: PLAN_SCHEMA }, signal);
  const first = readPlanAnswer(raw, template);
  const firstProblems = planProblems(first);
  if (firstProblems.length === 0) {
    return {
      plan: mergePlanAnswers(first, null, template),
      revised: false,
      firstProblems,
      revisedProblems: null,
    };
  }

  progress({ found: 0, part: 2, parts: 2 });
  let revisedRaw: unknown = null;
  try {
    revisedRaw = await structuredAnswer(
      { messages: revisionMessages(messages, raw ?? {}, firstProblems), schema: PLAN_SCHEMA },
      signal,
    );
  } catch (error) {
    // The first answer still counts when the revision fails; only a cancelled job stops here.
    rethrowIfAborted(signal, error);
  }
  const revised = revisedRaw === null ? null : readPlanAnswer(revisedRaw, template);
  return {
    plan: mergePlanAnswers(first, revised, template),
    revised: true,
    firstProblems,
    revisedProblems: revised ? planProblems(revised) : null,
  };
}
