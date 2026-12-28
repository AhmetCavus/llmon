import {
  clockMinutes,
  filterSkills,
  fitSteps,
  LOCALES,
  passageText,
  pickCertification,
  pickWeekGoal,
  PLAN_LIMITS,
  planApplySchema,
  planPreviewInputSchema,
  planPriority,
  placeSessions,
  splitBudget,
  templateWeekGoal,
  templateWording,
  weeksLeft,
  type NormalisedPlan,
  type PlanApplied,
  type PlanJob,
  type PlanPreview,
  type PlanStarted,
  type PlanWording,
  type Placement,
  type Skill,
  type TemplateReason,
} from "@llmon/shared";
import * as briefs from "../briefs/briefs.repository.js";
import * as experience from "../experience/experience.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError } from "../platform/errors.js";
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
import { findPassages } from "../skills/docs.retrieval.js";
import * as skills from "../skills/skills.repository.js";
import { generatePlan } from "./plan.generate.js";
import type { PlanPromptInput } from "./plan.prompt.js";

/**
 * Building a plan for a learning goal. Code decides the session count, durations, priority
 * and placement; with a model available, `generatePlan` has the model word the sessions
 * (steps, deliverable, check) and suggest resources, checks every session and asks for one
 * revision when needed. The model gets the learner's context from `planContext` and the
 * builder answers, which are never stored. Plans work toward the goal's strategic goal and
 * state the week's goal. A preview can be revised from the learner's feedback; the feedback
 * goes to the model only. The preview is only a proposal: nothing is saved until the learner
 * applies it, and applying checks everything again.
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
    part: view.progress.part || 1,
    error: (view.error as PlanJob["error"]) ?? null,
  };
}

/** How much of the goal's documentation one plan gets. */
const DOC_PASSAGES = { passages: 4, characters: 3_000 };

type Behind = PlanPromptInput["requirements"][number] & { experienceIds: string[] };

/**
 * The brief requirements a goal came from, with their brief's title, the review's verdict
 * and the experience entries the review cited for them.
 */
async function requirementsBehind(ownerId: string, skill: Skill): Promise<Behind[]> {
  const result: Behind[] = [];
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
        const verdict = brief.matching?.results[requirement.id];
        result.push({
          brief: brief.title,
          text: requirement.text,
          mandatory: requirement.mandatory,
          verdict: verdict ? { state: verdict.state, note: verdict.note } : null,
          experienceIds: (verdict?.cites ?? [])
            .filter((cite) => cite.kind === "experience")
            .map((cite) => cite.id),
        });
      }
    }
  }
  return result;
}

const clipText = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

/**
 * What the model may know about the learner for this goal, all of it the learner's own: the
 * related experience (linked to the skill or cited by the review), Established skills, the
 * goal's completed sessions, newest first, its open milestones in their order, and the passages
 * of its documentation that fit what this plan is about (`wish`: the aim or feedback).
 */
async function planContext(
  ownerId: string,
  skill: Skill,
  requirements: readonly Behind[],
  wish: readonly string[],
): Promise<NonNullable<PlanPromptInput["context"]>> {
  const related = new Set([
    ...skill.experienceIds,
    ...requirements.flatMap((entry) => entry.experienceIds),
  ]);
  const entries = (await experience.list(ownerId)).filter((entry) => related.has(entry.id));
  const established = filterSkills(await skills.list(ownerId), "established").map(
    (entry) => entry.name,
  );
  const completed = await sessions.listDoneForSkill(ownerId, skill.id, 10);
  const milestones = skill.milestones
    .filter((milestone) => !milestone.done)
    .map((milestone) => milestone.text);
  const passages = await findPassages(ownerId, [skill], {
    question: wish.join("\n"),
    background: [
      skill.name,
      skill.outcome,
      ...milestones,
      ...requirements.map((entry) => entry.text),
    ].join("\n"),
    within: skill.id,
    limits: DOC_PASSAGES,
  });
  return {
    experience: entries
      .slice(0, 6)
      .map((entry) =>
        [
          [entry.organization, entry.role].filter(Boolean).join(" · "),
          entry.skills.length > 0 && `skills: ${entry.skills.slice(0, 12).join(", ")}`,
          entry.description && clipText(entry.description.replace(/\s+/g, " "), 300),
        ]
          .filter(Boolean)
          .join(" · "),
      ),
    established: established.slice(0, 30),
    completed: completed.map((entry) => ({
      title: entry.title,
      outcome: entry.outcome,
      deliverable: entry.deliverable,
    })),
    milestones,
    documentation: passages.map(passageText),
  };
}

function compose(
  base: Pick<PlanPreview, "skillId" | "minutes" | "weekGoal" | "suggestedCertification">,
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
      steps: fitSteps(wording.sessions[index]!.steps, slot.minutes),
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

/** The strategic goal as the prompt gets it: certifications by name, paced from today. */
function strategyFor(skill: Skill, today: string): PlanPromptInput["strategy"] {
  return skill.strategy
    ? {
        ...skill.strategy,
        certifications: skill.strategy.certifications.map(({ name }) => name),
        weeksLeft: weeksLeft(skill.strategy.targetDate, today),
      }
    : null;
}

/**
 * The wording a revision falls back on per slot: the plan on screen, its steps fitted to the
 * slot, else the template's.
 */
function previousWording(
  revision: NonNullable<ReturnType<typeof planPreviewInputSchema.parse>["revision"]>,
  template: readonly PlanWording[],
  durations: readonly number[],
): PlanWording[] {
  return template.map((fallback, index) => {
    const previous = revision.sessions[index];
    return previous
      ? { ...previous, steps: fitSteps(previous.steps, durations[index]!), resourceUrls: [] }
      : fallback;
  });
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
  const copy = LOCALES[fields.locale].plan.template;
  const template = templateWording(copy, skill, durations);
  const templatePlan: NormalisedPlan = {
    sessions: template,
    resources: [],
    source: "template",
    weekGoal: "",
    certification: "",
  };
  const fallbackGoal = templateWeekGoal(copy, skill);
  const base = {
    skillId: skill.id,
    minutes: fields.minutes,
    weekGoal: pickWeekGoal(fields.aim, "", fallbackGoal),
    suggestedCertification: "",
  };
  const { revision } = fields;
  const place = async () =>
    placeSessions(
      durations.map((minutes) => ({ minutes })),
      await weekSessions(account.id, week),
      fields,
    );

  const placement = await place();
  if (revision && !(await cachedAvailability())) {
    // A template would silently drop the feedback; the learner keeps the plan on screen.
    throw new LlmonError(409, "model_unavailable");
  }
  if (placement.full) {
    return { job: null, preview: compose(base, templatePlan, placement, priority, null) };
  }
  const useModel = (Boolean(revision) || !fields.template) && (await cachedAvailability());
  if (!useModel) {
    const reason = fields.template ? "chosen" : "unavailable";
    return { job: null, preview: compose(base, templatePlan, placement, priority, reason) };
  }
  plansPerAccount.attempt(account.id);
  const view = modelJobs.start<PlanPreview>(account.id, KIND, async (signal, progress) => {
    const context = await planContext(account.id, skill, requirements, [
      fields.aim,
      revision?.feedback ?? "",
    ]);
    const fallback = revision ? previousWording(revision, template, durations) : template;
    const { plan: wording } = await generatePlan(
      {
        goal: {
          name: skill.name,
          level: skill.level,
          target: skill.target,
          outcome: skill.outcome,
        },
        durations,
        requirements: requirements.map(({ experienceIds: _cited, ...entry }) => entry),
        context,
        answers: { aim: fields.aim, style: fields.style, setup: fields.setup },
        strategy: strategyFor(skill, fields.today),
        revision,
        locale: fields.locale,
        template: fallback,
      },
      AbortSignal.any([signal, AbortSignal.timeout(STEP_TIMEOUT_MS)]),
      progress,
    );
    signal.throwIfAborted();
    if (revision && wording.source === "template") {
      // No usable revision: the learner keeps the plan on screen and sees why.
      throw new Error("unreadable: revision");
    }
    const extras = {
      weekGoal: pickWeekGoal(fields.aim, wording.weekGoal, revision?.weekGoal || fallbackGoal),
      suggestedCertification: pickCertification(skill.strategy, wording.certification),
    };
    // Placed again against the sessions stored now, which may have changed meanwhile.
    return compose({ ...base, ...extras }, wording, await place(), priority, "unusable");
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
  // Kept suggestions are saved first, so sessions can point at them by id.
  const saved = await resources.addForSkill(account.id, fields.skillId, fields.resources);
  const kept = new Set(fields.resources.map((entry) => entry.url.toLowerCase()));
  const idByUrl = new Map(
    (await resources.list(account.id))
      .filter((entry) => entry.skillId === fields.skillId && kept.has(entry.url.toLowerCase()))
      .map((entry) => [entry.url.toLowerCase(), entry.id]),
  );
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
      steps: fitSteps(session.steps, session.minutes),
      deliverable: session.deliverable,
      doneWhen: session.doneWhen,
      resourceIds: [
        ...new Set(
          session.resourceUrls.flatMap((url) => {
            const id = idByUrl.get(url.toLowerCase());
            return id ? [id] : [];
          }),
        ),
      ],
    })),
  );
  return { sessions: created.length, resources: saved.length };
}
