/**
 * Scores plan quality on the configured model, with the same code path as the API:
 *
 *   docker exec llmon-api node dist/scripts/planEval.js
 *   node server/dist/scripts/planEval.js            (from the repository, reading .env)
 *   node server/dist/scripts/planEval.js --verbose  (also prints every plan)
 *
 * It runs a fixed set of sample goals (no personal data) through `generatePlan`, one after
 * the other, and prints per goal whether the model's wording was used, whether a revision was
 * needed, the quality problems before and after, the suggestions kept, the week goal, a
 * suggested certification and the time taken, then a summary. Some goals have a strategic
 * goal, and one revises a plan from the learner's feedback. Nothing is stored. Run it once per model setting to compare models or
 * prompt changes.
 */
import "dotenv/config";
import {
  fitSteps,
  LOCALES,
  pickCertification,
  pickWeekGoal,
  splitBudget,
  templateWeekGoal,
  templateWording,
  type LearningStyle,
  type PlanProblem,
} from "@llmon/shared";
import {
  createInferenceProvider,
  describeSettings,
  inferenceSettings,
} from "../platform/inference/config.js";
import { ModelError, useInferenceProvider } from "../platform/inference/provider.js";
import { generatePlan } from "../plans/plan.generate.js";
import type { PlanPromptInput } from "../plans/plan.prompt.js";

type Fixture = {
  name: string;
  goal: PlanPromptInput["goal"];
  minutes: number;
  locale: "en" | "de";
  requirements?: PlanPromptInput["requirements"];
  context?: PlanPromptInput["context"];
  answers?: { aim: string; style: LearningStyle; setup: string };
  strategy?: NonNullable<PlanPromptInput["strategy"]>;
  revision?: NonNullable<PlanPromptInput["revision"]>;
};

const camera = (title: string, deliverable: string) => ({
  title,
  outcome: "You can show it running.",
  steps: [
    { text: "Set up the module", minutes: 20 },
    { text: "Implement the feature", minutes: 50 },
    { text: "Try it on a device", minutes: 20 },
  ],
  deliverable,
  doneWhen: "It runs on the device",
});

const none = { experience: [], established: [], completed: [] };

const FIXTURES: Fixture[] = [
  {
    name: "KMP camera, first plan",
    goal: {
      name: "Kotlin Multiplatform",
      level: "exploring",
      target: "independent",
      outcome: "Build a camera demo with a shared Kotlin contract",
    },
    minutes: 180,
    locale: "en",
    requirements: [
      {
        brief: "Mobile camera engineer",
        text: "integrate the device camera in the shared KMP module",
        mandatory: true,
        verdict: { state: "partial", note: "CameraX on Android only, no shared module yet." },
      },
    ],
    context: {
      experience: ["Health app vendor · Mobile Engineer · skills: Android, CameraX, Kotlin"],
      established: ["Kotlin", "Android"],
      completed: [],
    },
    answers: {
      aim: "have a shared camera contract with an Android implementation",
      style: "hands_on",
      setup: "Windows laptop, Android phone, no Mac",
    },
  },
  {
    name: "KMP camera, second week",
    goal: {
      name: "Kotlin Multiplatform",
      level: "practising",
      target: "independent",
      outcome: "Build a camera demo with a shared Kotlin contract",
    },
    minutes: 180,
    locale: "en",
    context: {
      experience: [],
      established: ["Kotlin", "Android"],
      completed: [
        {
          title: "Write the expect/actual camera contract",
          outcome: "You can show a shared camera interface.",
          deliverable: "A commit with the contract",
        },
        {
          title: "Implement the Android camera with CameraX",
          outcome: "You can capture a photo through the shared API.",
          deliverable: "A running preview on the phone",
        },
      ],
    },
  },
  {
    name: "German B2, from scratch",
    goal: { name: "Deutsch", level: "new", target: "practising", outcome: "" },
    minutes: 120,
    locale: "de",
    answers: { aim: "", style: "reading", setup: "" },
  },
  {
    name: "FHIR with a named certificate",
    goal: { name: "HL7 FHIR R4", level: "new", target: "practising", outcome: "" },
    minutes: 180,
    locale: "en",
    requirements: [
      {
        brief: "Healthcare integration developer",
        text: "HL7 FHIR R4 Proficiency certificate",
        mandatory: true,
        verdict: { state: "gap", note: "No FHIR work documented." },
      },
    ],
  },
  {
    name: "Rust basics, short budget",
    goal: { name: "Rust", level: "new", target: "exploring", outcome: "" },
    minutes: 90,
    locale: "en",
    answers: { aim: "", style: "video", setup: "" },
  },
  {
    name: "Kubernetes without cloud access",
    goal: {
      name: "Kubernetes",
      level: "practising",
      target: "independent",
      outcome: "Deploy a small service with a rolling update",
    },
    minutes: 240,
    locale: "en",
    answers: { aim: "", style: "mixed", setup: "Windows laptop, no cloud account" },
  },
  {
    name: "Terraform with open milestones",
    goal: { name: "Terraform", level: "exploring", target: "independent", outcome: "" },
    minutes: 180,
    locale: "en",
    context: {
      ...none,
      milestones: ["Use remote state with locking", "Review a plan in CI before applying"],
    },
  },
  {
    name: "Terraform with documentation",
    goal: { name: "Terraform", level: "exploring", target: "independent", outcome: "" },
    minutes: 180,
    locale: "en",
    context: {
      ...none,
      documentation: [
        '[Terraform · entry "Team conventions" · Remote state]\nState lives in an S3 bucket per environment. Locking uses a DynamoDB table named tf-locks. Never run apply from a laptop; open a pull request and let CI plan it.',
        '[Terraform · entry "Team conventions" · Modules]\nA module has main.tf, variables.tf and outputs.tf. Every variable has a description and a type. Pin provider versions in versions.tf.',
      ],
    },
  },
  {
    name: "Kotlin Coroutines in German with documentation",
    goal: {
      name: "Kotlin Coroutines",
      level: "exploring",
      target: "practising",
      outcome: "Netzwerkaufrufe ohne blockierte Oberfläche ausführen",
    },
    minutes: 120,
    locale: "de",
    context: {
      ...none,
      documentation: [
        '[Kotlin Coroutines · entry "Spickzettel" · Dispatcher]\nDispatchers.IO ist für Netzwerk und Dateien, Dispatchers.Default für Rechenarbeit, Dispatchers.Main für die Oberfläche. Mit withContext wechselt man den Dispatcher.',
        '[Kotlin Coroutines · entry "Spickzettel" · Abbruch]\nEin abgebrochener Scope bricht alle Kinder ab. Lange Schleifen prüfen isActive oder rufen ensureActive auf.',
      ],
    },
  },
  {
    name: "SQL performance in German",
    goal: {
      name: "SQL-Performance",
      level: "practising",
      target: "advanced",
      outcome: "Langsame Abfragen mit Indizes beschleunigen",
    },
    minutes: 150,
    locale: "de",
    context: { ...none, established: ["SQL", "PostgreSQL"] },
  },
  {
    name: "Android accessibility, transferable",
    goal: { name: "Android accessibility", level: "exploring", target: "independent", outcome: "" },
    minutes: 180,
    locale: "en",
    requirements: [
      {
        brief: "Mobile camera engineer",
        text: "Android accessibility experience",
        mandatory: true,
        verdict: { state: "transferable", note: "TalkBack labels in a ticket app." },
      },
    ],
    context: {
      experience: ["Transit app vendor · Android Engineer · skills: TalkBack, Jetpack Compose"],
      established: ["Android", "Jetpack Compose"],
      completed: [],
    },
  },
  {
    name: "Public speaking in German",
    goal: { name: "Präsentieren", level: "new", target: "practising", outcome: "" },
    minutes: 90,
    locale: "de",
    answers: { aim: "einen 5-Minuten-Vortrag halten", style: "hands_on", setup: "" },
  },
  {
    name: "AWS, certification to suggest, 10 weeks left",
    goal: { name: "AWS", level: "new", target: "practising", outcome: "" },
    minutes: 180,
    locale: "en",
    strategy: {
      kind: "certification",
      certifications: [],
      description: "",
      targetDate: "2027-02-06",
      weeksLeft: 10,
    },
  },
  {
    name: "Kubernetes CKA in 3 weeks (German)",
    goal: { name: "Kubernetes", level: "practising", target: "independent", outcome: "" },
    minutes: 240,
    locale: "de",
    strategy: {
      kind: "certification",
      certifications: ["Certified Kubernetes Administrator (CKA)"],
      description: "",
      targetDate: "2026-12-19",
      weeksLeft: 3,
    },
  },
  {
    name: "KMP camera, revised from feedback",
    goal: {
      name: "Kotlin Multiplatform",
      level: "exploring",
      target: "independent",
      outcome: "Build a camera demo with a shared Kotlin contract",
    },
    minutes: 180,
    locale: "en",
    strategy: {
      kind: "project",
      certifications: [],
      description: "a portfolio camera app for Android and iOS",
      targetDate: "",
      weeksLeft: null,
    },
    revision: {
      feedback:
        "I have no Mac, so drop the iOS part and focus on Android with the shared contract.",
      weekGoal: "Run the camera on Android and iOS",
      sessions: [
        camera("Write the expect/actual camera contract", "A commit with the contract"),
        camera("Implement the iOS camera with AVFoundation", "A preview on an iPhone"),
      ],
    },
  },
];

const verbose = process.argv.includes("--verbose");

const { settings, problems } = inferenceSettings(process.env);
if (!settings) {
  console.error(`FAILED: configuration: ${problems.join("; ")}`);
  process.exit(1);
}
useInferenceProvider(createInferenceProvider(settings));
console.log(`provider: ${describeSettings(settings)}\n`);

const codes = (list: { problems: PlanProblem[] }[] | null) =>
  list === null
    ? "unreadable"
    : list.length === 0
      ? "-"
      : list.map((entry) => entry.problems.join("+")).join(", ");

let slots = 0;
let firstPass = 0;
let finalModel = 0;
let revisions = 0;
let totalMs = 0;
for (const fixture of FIXTURES) {
  const durations = splitBudget(fixture.minutes);
  const copy = LOCALES[fixture.locale].plan.template;
  const generic = templateWording(copy, fixture.goal, durations);
  // A revision falls back on the plan on screen, as the plans service does.
  const template = fixture.revision
    ? generic.map((fallback, index) => {
        const previous = fixture.revision!.sessions[index];
        return previous
          ? { ...previous, steps: fitSteps(previous.steps, durations[index]!), resourceUrls: [] }
          : fallback;
      })
    : generic;
  const answers = fixture.answers ?? { aim: "", style: "mixed" as const, setup: "" };
  const started = Date.now();
  try {
    const result = await generatePlan(
      {
        goal: fixture.goal,
        durations,
        requirements: fixture.requirements ?? [],
        context: fixture.context ?? none,
        answers,
        strategy: fixture.strategy ?? null,
        revision: fixture.revision ?? null,
        locale: fixture.locale,
        template,
      },
      AbortSignal.timeout(15 * 60 * 1000),
    );
    const ms = Date.now() - started;
    totalMs += ms;
    slots += durations.length;
    firstPass += durations.length - result.firstProblems.length;
    const model = result.plan.sessions.filter((session, index) => session !== template[index]);
    finalModel += model.length;
    revisions += result.revised ? 1 : 0;
    console.log(
      [
        `${fixture.name}:`,
        `  source ${result.plan.source}, ${model.length}/${durations.length} sessions from the model`,
        `  revision ${result.revised ? "yes" : "no"}; problems first: ${codes(result.firstProblems)}${result.revised ? `; after: ${codes(result.revisedProblems)}` : ""}`,
        `  suggestions ${result.plan.resources.length}; ${(ms / 1000).toFixed(1)} s`,
        `  first title: ${result.plan.sessions[0]?.title ?? ""}`,
        `  week goal: ${pickWeekGoal(answers.aim, result.plan.weekGoal, fixture.revision?.weekGoal || templateWeekGoal(copy, fixture.goal))}`,
        ...(fixture.strategy?.kind === "certification"
          ? [
              `  certification suggested: ${pickCertification(fixture.strategy, result.plan.certification) || "-"}`,
            ]
          : []),
      ].join("\n"),
    );
    if (verbose) {
      console.log(JSON.stringify(result.plan, null, 2));
    }
  } catch (error) {
    console.log(
      `${fixture.name}: FAILED ${error instanceof ModelError ? error.describe() : String(error)}`,
    );
  }
}

const share = (value: number) => (slots === 0 ? "-" : `${Math.round((value / slots) * 100)} %`);
console.log(
  [
    "",
    `Summary over ${FIXTURES.length} goals, ${slots} sessions:`,
    `  passing on the first answer: ${share(firstPass)}`,
    `  from the model after revision: ${share(finalModel)}`,
    `  revisions asked: ${revisions} of ${FIXTURES.length}`,
    `  average time per plan: ${(totalMs / FIXTURES.length / 1000).toFixed(1)} s`,
  ].join("\n"),
);
