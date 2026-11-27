import {
  clockMinutes,
  LOCALES,
  normalisePlanAnswer,
  PLAN_LIMITS,
  planApplySchema,
  planPreviewInputSchema,
  planPriority,
  placeSessions,
  splitBudget,
  templateWording,
  type NormalisedPlan,
  type PlanApplied,
  type PlanJob,
  type PlanPreview,
  type PlanStarted,
  type Placement,
  type Skill,
  type TemplateReason,
} from "@llmon/shared";
import * as briefs from "../briefs/briefs.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError } from "../platform/errors.js";
import { structuredAnswer } from "../platform/inference/answer.js";
import { cachedAvailability } from "../platform/inference/provider.js";
import { modelJobs, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import * as resources from "../resources/resources.repository.js";
import {
  assertFree,
  assertInWeek,
  assertRoom,
  currentWeek,
  learningGoal,
  weekSessions,
} from "../sessions/sessions.service.js";
import * as sessions from "../sessions/sessions.repository.js";
import { PLAN_SCHEMA, planMessages } from "./plan.prompt.js";

/**
 * Building a plan for a learning goal. Code decides the session count, durations, priority
 * and placement; with a model available, one model call words the sessions and suggests
 * resources, and `normalisePlanAnswer` checks the answer. The preview is only a proposal:
 * nothing is saved until the learner applies it, and applying checks everything again.
 */

const KIND = "plan";

/** One step may take this long on a slow model; the job timeout is the outer limit. */
const STEP_TIMEOUT_MS = 15 * 60 * 1000;

const plansPerAccount = new RateLimiter(30, 60 * 60 * 1000);

function toPlanJob(view: JobView<PlanPreview>): PlanJob {
  return {
    id: view.id,
    state: view.state,
    position: view.position,
    startedAt: view.startedAt,
    preview: view.result,
    error: (view.error as PlanJob["error"]) ?? null,
  };
}

/** The brief requirements a goal came from, with their brief's title. */
async function requirementsBehind(ownerId: string, skill: Skill) {
  const result: { brief: string; text: string; mandatory: boolean }[] = [];
  const briefIds = [
    ...new Set(
      skill.sources.flatMap((source) =>
        source.kind === "brief" && source.briefId ? [source.briefId] : [],
      ),
    ),
  ];
  for (const briefId of briefIds) {
    const brief = await briefs.find(ownerId, briefId);
    for (const source of skill.sources) {
      const requirement =
        source.briefId === briefId
          ? brief?.extraction?.requirements.find((entry) => entry.id === source.requirementId)
          : undefined;
      if (brief && requirement) {
        result.push({
          brief: brief.title,
          text: requirement.text,
          mandatory: requirement.mandatory,
        });
      }
    }
  }
  return result;
}

function compose(
  base: Pick<PlanPreview, "skillId" | "minutes">,
  wording: NormalisedPlan,
  placement: Placement,
  priority: PlanPreview["sessions"][number]["priority"],
  reason: TemplateReason | null,
): PlanPreview {
  if (placement.full) {
    return { ...base, sessions: [], resources: [], source: wording.source, reason, full: true };
  }
  return {
    ...base,
    sessions: placement.slots.map((slot, index) => ({
      ...wording.sessions[index]!,
      date: slot.date,
      start: slot.start,
      minutes: slot.minutes,
      priority,
    })),
    resources: wording.resources,
    source: wording.source,
    reason: wording.source === "template" ? reason : null,
    full: false,
  };
}

/**
 * Starts a preview: a model job when a model is available and the learner did not ask for
 * the template, otherwise the template preview at once. A week without room for the sessions
 * answers at once with a full preview, without asking the model.
 */
export async function preview(account: Account, input: unknown): Promise<PlanStarted> {
  const fields = planPreviewInputSchema.parse(input);
  const week = currentWeek(fields.today);
  const skill = await learningGoal(account.id, fields.skillId);
  const requirements = await requirementsBehind(account.id, skill);
  const durations = splitBudget(fields.minutes);
  const priority = planPriority(requirements);
  const template = templateWording(LOCALES[fields.locale].plan.template, skill, durations.length);
  const templatePlan: NormalisedPlan = { sessions: template, resources: [], source: "template" };
  const base = { skillId: skill.id, minutes: fields.minutes };
  const place = async () =>
    placeSessions(
      durations.map((minutes) => ({ minutes })),
      await weekSessions(account.id, week),
      fields,
    );

  const placement = await place();
  if (placement.full) {
    return { job: null, preview: compose(base, templatePlan, placement, priority, null) };
  }
  const useModel = !fields.template && (await cachedAvailability());
  if (!useModel) {
    const reason = fields.template ? "chosen" : "unavailable";
    return { job: null, preview: compose(base, templatePlan, placement, priority, reason) };
  }
  plansPerAccount.attempt(account.id);
  const view = modelJobs.start<PlanPreview>(account.id, KIND, async (signal, progress) => {
    progress({ found: 0, part: 1, parts: 1 });
    const raw = await structuredAnswer(
      {
        messages: planMessages({
          goal: {
            name: skill.name,
            level: skill.level,
            target: skill.target,
            outcome: skill.outcome,
          },
          durations,
          requirements,
          locale: fields.locale,
        }),
        schema: PLAN_SCHEMA,
      },
      AbortSignal.any([signal, AbortSignal.timeout(STEP_TIMEOUT_MS)]),
    );
    const wording = normalisePlanAnswer(raw, template);
    signal.throwIfAborted();
    // Placed again against the sessions stored now, which may have changed meanwhile.
    return compose(base, wording, await place(), priority, "unusable");
  });
  return { job: toPlanJob(view), preview: null };
}

export async function job(account: Account, id: string): Promise<PlanJob> {
  return toPlanJob(modelJobs.get<PlanPreview>(account.id, KIND, id));
}

export async function cancel(account: Account, id: string): Promise<{ id: string }> {
  return modelJobs.cancel(account.id, KIND, id);
}

/**
 * Saves what the learner kept from a preview: its sessions and the accepted suggestions.
 * The week, the placement window and overlaps are checked against the sessions stored now.
 */
export async function apply(account: Account, input: unknown): Promise<PlanApplied> {
  const fields = planApplySchema.parse(input);
  const week = currentWeek(fields.today);
  await learningGoal(account.id, fields.skillId);
  const existing = await weekSessions(account.id, week);
  const accepted: (typeof fields.sessions)[number][] = [];
  for (const session of fields.sessions) {
    assertInWeek(week, session.date);
    const start = clockMinutes(session.start);
    if (start < PLAN_LIMITS.dayStart || start + session.minutes > PLAN_LIMITS.dayEnd) {
      throw new LlmonError(400, "invalid_input");
    }
    assertFree(session, [...existing, ...accepted]);
    accepted.push(session);
  }
  await assertRoom(account.id, existing, accepted.length);
  if ((await resources.count(account.id)) + fields.resources.length > PLAN_LIMITS.resources) {
    throw new LlmonError(409, "resource_limit");
  }
  const created = await sessions.createMany(
    account.id,
    accepted.map((session) => ({
      skillId: fields.skillId,
      title: session.title,
      outcome: session.outcome,
      date: session.date,
      start: session.start,
      minutes: session.minutes,
      priority: session.priority,
      done: false,
      doneAt: null,
      source: fields.source,
    })),
  );
  const saved = await resources.addForSkill(account.id, fields.skillId, fields.resources);
  return { sessions: created.length, resources: saved.length };
}
