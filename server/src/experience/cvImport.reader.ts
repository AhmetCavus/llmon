import {
  mergeSuggestions,
  normaliseSuggestions,
  splitCvText,
  type CvSuggestions,
} from "@llmon/shared";
import { closeJson } from "../platform/inference/answer.js";
import { inference, ModelError } from "../platform/inference/provider.js";
import type { JobProgress } from "../platform/modelJobs.js";
import { CV_SCHEMA, cvMessages } from "./cvImport.prompt.js";

export type CvReader = (
  text: string,
  signal: AbortSignal,
  progress: (update: JobProgress) => void,
) => Promise<CvSuggestions>;

/** One part may take this long on a slow model; the job timeout is the outer limit. */
const PART_TIMEOUT_MS = 15 * 60 * 1000;

/**
 * Reads the CV part by part, counting entries as they appear in the streamed answer, then
 * merges the parts (ported from assma). A part the model cannot answer as JSON is skipped
 * unless every part fails.
 */
export const readCv: CvReader = async (text, signal, progress) => {
  const parts = splitCvText(text);
  const results: CvSuggestions[] = [];
  let found = 0;
  for (const [index, part] of parts.entries()) {
    progress({ found, part: index + 1, parts: parts.length });
    const partSignal = AbortSignal.any([signal, AbortSignal.timeout(PART_TIMEOUT_MS)]);
    let output = "";
    try {
      for await (const delta of inference().streamStructured(
        { messages: cvMessages(part, index + 1, parts.length), schema: CV_SCHEMA },
        partSignal,
      )) {
        output += delta;
        const current = (output.match(/"organization"\s*:/g) ?? []).length;
        progress({ found: found + current, part: index + 1, parts: parts.length });
      }
    } catch (error) {
      // A model stuck after its answer still wrote one; anything else ends the import.
      if (!(error instanceof ModelError && error.code === "repetition")) {
        throw error;
      }
    }
    const raw = parseAnswer(output);
    if (raw === null) {
      continue;
    }
    results.push(normaliseSuggestions(raw, part));
    found = mergeSuggestions(results).experience.length;
  }
  if (results.length === 0) {
    throw new Error("unreadable");
  }
  return mergeSuggestions(results);
};

function parseAnswer(output: string): unknown | null {
  for (const candidate of [output, closeJson(output)]) {
    try {
      return JSON.parse(candidate) as unknown;
    } catch {
      // Try the repaired text next.
    }
  }
  return null;
}
