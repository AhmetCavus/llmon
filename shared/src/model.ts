import { z } from "zod";

/**
 * Whether the configured model answers; `model` is empty when none is configured. `assistant`
 * says the same of the assistant's agent, which has a model of its own.
 */
export const modelStatusSchema = z.object({
  available: z.boolean(),
  model: z.string(),
  assistant: z.boolean().default(false),
});
export type ModelStatus = z.infer<typeof modelStatusSchema>;

/** States of a background model task, as the job queue reports them. */
export const JOB_STATES = ["queued", "reading", "done", "failed"] as const;
export type JobState = (typeof JOB_STATES)[number];

/** Why a task failed: the setup, a broken answer, the time limit or the learner. */
export const JOB_ERRORS = ["model_unavailable", "unreadable", "timeout", "cancelled"] as const;
export type JobError = (typeof JOB_ERRORS)[number];
