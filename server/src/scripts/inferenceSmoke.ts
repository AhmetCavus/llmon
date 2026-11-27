/**
 * Checks the configured model end to end, with the same settings and code path as the API:
 *
 *   docker exec llmon-api node dist/scripts/inferenceSmoke.js
 *   node server/dist/scripts/inferenceSmoke.js   (from the repository, reading .env)
 *
 * Settings can be overridden per run with `docker exec -e LLM_MODEL=… llmon-api …`.
 * It sends one short sample brief (no personal data), streams the requirement extraction and
 * validates it like a real brief. Exit code 0 means the provider works for llmon.
 * Ported from assma's script of the same name.
 */
import "dotenv/config";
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
console.log("OK: the provider answers with schema-valid JSON.");
