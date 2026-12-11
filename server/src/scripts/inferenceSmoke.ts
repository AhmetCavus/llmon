/**
 * Checks the configured model end to end, with the same settings and code path as the API:
 *
 *   docker exec llmon-api node dist/scripts/inferenceSmoke.js
 *   node server/dist/scripts/inferenceSmoke.js   (from the repository, reading .env)
 *
 * Settings can be overridden per run with `docker exec -e LLM_MODEL=… llmon-api …`.
 * It sends one short sample brief (no personal data), streams the requirement extraction and
 * validates it like a real brief, then asks for a learning plan for a sample goal and checks it
 * like a real plan preview (without the revision step; `planEval` scores plans in full), and finally asks the assistant to make a sample skill a learning
 * goal and checks the action it proposes. Exit code 0 means the provider works for llmon.
 * Ported from assma's script of the same name.
 */
import "dotenv/config";
import {
  assistantRequestSchema,
  LOCALES,
  normalisePlanAnswer,
  splitBudget,
  templateWording,
  type Skill,
} from "@llmon/shared";
import { answerSchema, assistantMessages, targetsFor } from "../assistant/assistant.prompt.js";
import { normaliseAnswer } from "../assistant/assistant.service.js";
import {
  EXTRACTION_SCHEMA,
  extractionMessages,
  normaliseExtraction,
} from "../briefs/extraction.prompt.js";
import {
  createInferenceProvider,
  describeSettings,
  inferenceSettings,
} from "../platform/inference/config.js";
import { ModelError } from "../platform/inference/provider.js";
import { PLAN_SCHEMA, planMessages } from "../plans/plan.prompt.js";

const SAMPLE = {
  title: "Mobile camera engineer",
  description: `We build a health app with a shared Kotlin Multiplatform core.
Must have Kotlin Multiplatform and Android accessibility experience.
You will integrate the device camera in the shared KMP module (CameraX on Android).
Nice to have: German at B2 level.`,
};

const fail = (message: string): never => {
  console.error(`FAILED: ${message}`);
  process.exit(1);
};

const { settings, problems } = inferenceSettings(process.env);
if (!settings) {
  fail(`configuration: ${problems.join("; ")}`);
}
const provider = createInferenceProvider(settings!);
console.log(`provider: ${describeSettings(settings!)}`);

const available = await provider.modelAvailable(AbortSignal.timeout(10_000));
console.log(`model listed: ${available ? "yes" : "no"}`);

const started = Date.now();
let firstAt = 0;
let fragments = 0;
let output = "";
try {
  for await (const fragment of provider.streamStructured(
    { messages: extractionMessages(SAMPLE.title, SAMPLE.description), schema: EXTRACTION_SCHEMA },
    AbortSignal.timeout(5 * 60 * 1000),
  )) {
    firstAt ||= Date.now();
    fragments += 1;
    output += fragment;
  }
} catch (error) {
  fail(error instanceof ModelError ? error.describe() : String(error));
}
const done = Date.now();
console.log(
  `streamed: ${fragments} fragments, first after ${firstAt ? firstAt - started : "-"} ms, all after ${done - started} ms`,
);

let requirements: ReturnType<typeof normaliseExtraction> = [];
try {
  requirements = normaliseExtraction(JSON.parse(output));
} catch {
  fail(`the answer is not valid extraction JSON: ${output.slice(0, 300)}`);
}
console.log(JSON.stringify(requirements, null, 2));
if (requirements.length < 2) {
  fail("the JSON is valid but fewer than two requirements were found");
}
if (!available) {
  console.warn("warning: the answer works, but the model list does not name the model exactly");
}

// A learning plan for a sample goal: 180 minutes become two sessions of 90 minutes.
const goal = {
  name: "Kotlin Multiplatform",
  level: "exploring",
  target: "independent",
  outcome: "Build a camera demo with a shared Kotlin contract",
};
const durations = splitBudget(180);
const planStarted = Date.now();
let planOutput = "";
try {
  for await (const fragment of provider.streamStructured(
    {
      messages: planMessages({
        goal,
        durations,
        requirements: [
          {
            brief: SAMPLE.title,
            text: "integrate the device camera in the shared KMP module",
            mandatory: true,
          },
        ],
        locale: "en",
      }),
      schema: PLAN_SCHEMA,
    },
    AbortSignal.timeout(5 * 60 * 1000),
  )) {
    planOutput += fragment;
  }
} catch (error) {
  fail(`plan: ${error instanceof ModelError ? error.describe() : String(error)}`);
}
console.log(`plan: answered after ${Date.now() - planStarted} ms`);
let planRaw: unknown = null;
try {
  planRaw = JSON.parse(planOutput);
} catch {
  console.warn(`warning: the plan answer is not valid JSON: ${planOutput.slice(0, 300)}`);
}
const plan = normalisePlanAnswer(
  planRaw,
  templateWording(LOCALES.en.plan.template, goal, durations),
);
console.log(JSON.stringify(plan, null, 2));
console.log(
  plan.source === "model"
    ? `plan: the model's answer was used (${plan.resources.length} suggestions kept; steps per session ${plan.sessions.map((session) => session.steps.length).join("/")}; ${plan.sessions.filter((session) => session.deliverable).length} with a result)`
    : "plan: the answer was unusable, so a preview would fall back to the template",
);
// The assistant on the Skills page, with two sample skills and its two services.
const sampleSkill = (id: string, name: string, status: Skill["status"]): Skill => ({
  id,
  name,
  key: name.toLowerCase(),
  aliases: [],
  level: "exploring",
  target: "independent",
  status,
  outcome: "",
  evidenceNote: "",
  experienceIds: [],
  sources: [],
  strategy: null,
  color: "lime",
  milestones: [],
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString(),
});
const assistantContext = {
  page: "Skills: the learner's skill profile with levels and learning status.",
  sections: [
    {
      tag: "skills",
      text: "- Kotlin Multiplatform · needs_review · level exploring, target independent\n- Swift · learning · level new, target independent",
    },
  ],
  skills: [
    sampleSkill("64a000000000000000000001", "Kotlin Multiplatform", "needs_review"),
    sampleSkill("64a000000000000000000002", "Swift", "learning"),
  ],
  sessions: [],
};
const question = assistantRequestSchema.parse({
  message: "Please make Kotlin Multiplatform one of my learning goals.",
  view: { page: "skills" },
  services: ["add_skill", "set_skill_status"],
});
const assistantStarted = Date.now();
let assistantOutput = "";
try {
  for await (const fragment of provider.streamStructured(
    {
      messages: assistantMessages(question, assistantContext, targetsFor()),
      schema: answerSchema(question.services, targetsFor()),
    },
    AbortSignal.timeout(4 * 60 * 1000),
  )) {
    assistantOutput += fragment;
  }
} catch (error) {
  fail(`assistant: ${error instanceof ModelError ? error.describe() : String(error)}`);
}
console.log(`assistant: answered after ${Date.now() - assistantStarted} ms`);
let assistantRaw: unknown = null;
try {
  assistantRaw = JSON.parse(assistantOutput);
} catch {
  fail(`assistant: the answer is not valid JSON: ${assistantOutput.slice(0, 300)}`);
}
const answer = normaliseAnswer(assistantRaw, question, assistantContext, targetsFor());
console.log(JSON.stringify(answer, null, 2));
console.log(
  answer?.action.kind === "set_skill_status"
    ? "assistant: proposed setting the learning status, as asked"
    : `assistant: proposed "${answer?.action.kind ?? "nothing usable"}" instead of setting the status`,
);
console.log("OK: the provider answers with schema-valid JSON.");
