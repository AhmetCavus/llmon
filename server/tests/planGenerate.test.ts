import assert from "node:assert/strict";
import { test } from "node:test";
import { fitSteps, LOCALES, templateWording } from "@llmon/shared";
import {
  useInferenceProvider,
  type InferenceProvider,
  type StructuredRequest,
} from "../src/platform/inference/provider.ts";
import { generatePlan } from "../src/plans/plan.generate.ts";
import { planMessages } from "../src/plans/plan.prompt.ts";

/** A provider that answers from a queue and records every request. */
function fakeProvider(answers: string[]) {
  const requests: StructuredRequest[] = [];
  const provider: InferenceProvider = {
    modelId: "fake",
    modelAvailable: async () => true,
    async *streamStructured(request) {
      requests.push(request);
      const answer = answers.shift() ?? "";
      yield answer.slice(0, 10);
      yield answer.slice(10);
    },
  };
  useInferenceProvider(provider);
  return requests;
}

const goal = {
  name: "Kotlin Multiplatform",
  level: "exploring",
  target: "independent",
  outcome: "",
};
const durations = [90, 60];
const template = templateWording(LOCALES.en.plan.template, goal, durations);
const input = { goal, durations, requirements: [], locale: "en" as const, template };

const session = (title: string, extra: object = {}) => ({
  title,
  steps: [
    { text: "Sketch the interface", minutes: 20 },
    { text: "Implement it", minutes: 50 },
    { text: "Test it", minutes: 20 },
  ],
  deliverable: "A commit with the interface",
  doneWhen: "The test passes",
  outcome: "You can show a shared camera interface.",
  resources: [],
  ...extra,
});
const answer = (...sessions: object[]) =>
  JSON.stringify({ sessions, resources: [], certificates: [] });

test("a passing first answer makes one call", async () => {
  const requests = fakeProvider([
    answer(session("Write the camera contract"), session("Build the Android adapter")),
  ]);
  const parts: number[] = [];
  const result = await generatePlan(input, new AbortController().signal, (update) =>
    parts.push(update.part),
  );
  assert.equal(requests.length, 1);
  assert.equal(result.revised, false);
  assert.deepEqual(parts, [1]);
  assert.deepEqual(
    result.plan.sessions.map((entry) => entry.title),
    ["Write the camera contract", "Build the Android adapter"],
  );
  assert.deepEqual(
    result.plan.sessions.map((entry) => entry.steps.reduce((sum, step) => sum + step.minutes, 0)),
    [90, 60],
  );
});

test("a vague title makes exactly two calls and shows the revised title", async () => {
  const requests = fakeProvider([
    answer(session("Explore Kotlin Multiplatform architecture"), session("Build the adapter")),
    answer(session("Write an expect/actual camera contract"), session("Build the adapter")),
  ]);
  const parts: number[] = [];
  const result = await generatePlan(input, new AbortController().signal, (update) =>
    parts.push(update.part),
  );
  assert.equal(requests.length, 2);
  assert.deepEqual(parts, [1, 2]);
  assert.equal(result.revised, true);
  assert.deepEqual(result.firstProblems, [{ session: 1, problems: ["vague_title"] }]);
  assert.deepEqual(result.revisedProblems, []);
  assert.equal(result.plan.sessions[0]!.title, "Write an expect/actual camera contract");
  const revision = requests[1]!.messages;
  assert.equal(revision.at(-2)!.role, "assistant");
  assert.match(revision.at(-1)!.content, /Session 1: the title names a topic/);
});

test("an unreadable revision keeps the passing first-answer slots", async () => {
  const requests = fakeProvider([
    answer(session("Explore it"), session("Build the Android adapter")),
    "not json at all",
  ]);
  const result = await generatePlan(input, new AbortController().signal);
  assert.equal(requests.length, 2);
  assert.equal(result.revisedProblems, null);
  assert.equal(result.plan.source, "model");
  assert.deepEqual(result.plan.sessions[0], template[0], "failing slot: template");
  assert.equal(result.plan.sessions[1]!.title, "Build the Android adapter");
});

test("an unreadable first answer is revised, then falls back to the template", async () => {
  fakeProvider(["{", "{}"]);
  const result = await generatePlan(input, new AbortController().signal);
  assert.equal(result.revised, true);
  assert.equal(result.plan.source, "template");
  assert.deepEqual(result.plan.sessions, template);
});

test("a revision from feedback keeps the durations, passes the gate and falls back to the plan on screen", async () => {
  // As the plans service passes it: the plan on screen, steps fitted to each slot.
  const previous = [session("Build the iOS camera"), session("Build the Android adapter")].map(
    ({ resources: _resources, ...entry }, index) => ({
      ...entry,
      steps: fitSteps(entry.steps, durations[index]!),
      resourceUrls: [],
    }),
  );
  const revision = {
    feedback: "I have no Mac, drop iOS",
    weekGoal: "Two platforms",
    sessions: previous.map(({ resourceUrls: _urls, ...rest }) => rest),
  };
  const requests = fakeProvider([
    JSON.stringify({
      weekGoal: "Ship the Android camera",
      certification: "",
      sessions: [session("Explore the Android camera"), session("Wire the shared contract")],
      resources: [],
      certificates: [],
    }),
    JSON.stringify({
      weekGoal: "Ship the Android camera",
      certification: "",
      sessions: [session("Explore it again"), session("Wire the shared contract")],
      resources: [],
      certificates: [],
    }),
  ]);
  const result = await generatePlan(
    { ...input, revision, template: previous },
    new AbortController().signal,
  );
  assert.equal(requests.length, 2, "the feedback call plus one quality revision");
  assert.match(String(requests[0]!.messages.at(-1)!.content), /<learner_feedback>/);
  assert.match(String(requests[1]!.messages.at(-1)!.content), /Session 1/);
  assert.deepEqual(
    result.plan.sessions.map((entry) => entry.title),
    ["Build the iOS camera", "Wire the shared contract"],
    "a slot failing twice keeps the plan on screen, not the generic template",
  );
  assert.deepEqual(
    result.plan.sessions.map((entry) => entry.steps.reduce((sum, step) => sum + step.minutes, 0)),
    [90, 60],
  );
  assert.equal(result.plan.weekGoal, "Ship the Android camera");
});

test("open milestones reach the plan request in their order", () => {
  const user = (context?: object) =>
    planMessages({ ...input, context: context as never })[1]!.content;
  const withMilestones = user({
    experience: [],
    established: [],
    completed: [],
    milestones: ["Deploy a service with a Helm chart", "Write a readiness probe"],
  });
  assert.match(
    withMilestones,
    /<open_milestones>\n- Deploy a service with a Helm chart\n- Write a readiness probe\n<\/open_milestones>/,
  );
  const system = (context?: object) =>
    planMessages({ ...input, context: context as never })[0]!.content;
  assert.match(
    system({ experience: [], established: [], completed: [], milestones: ["Write a probe"] }),
    /open milestones for this goal/,
  );
  // Without milestones, the request is the one from before milestones existed.
  assert.doesNotMatch(user(), /open_milestones/);
  assert.doesNotMatch(system(), /milestones/);
});
