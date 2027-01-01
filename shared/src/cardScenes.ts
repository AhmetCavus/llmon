import { z } from "zod";
import { JOB_ERRORS, JOB_STATES } from "./model.js";

/**
 * Memory lines: a comparison that translates a learning card into something familiar. The
 * learner writes it or picks one of the assistant's ideas; a card is sent to the model only
 * for that request.
 */

export const SCENE_LIMITS = { line: 120, ideas: 3 } as const;

export const cardSceneSchema = z.object({
  line: z.string().trim().min(1, "required").max(SCENE_LIMITS.line, "too_long"),
});
export type CardScene = z.infer<typeof cardSceneSchema>;

export const sceneJobSchema = z.object({
  id: z.string(),
  state: z.enum(JOB_STATES),
  position: z.number().int().min(0),
  startedAt: z.string().datetime(),
  ideas: z.array(z.string()).nullable(),
  error: z.enum(JOB_ERRORS).nullable(),
});
export type SceneJob = z.infer<typeof sceneJobSchema>;

/** Letters outside the Latin script; models sometimes slip into another one mid-sentence. */
export const OTHER_SCRIPT = /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u;

/**
 * The usable ideas of the model's answer for a card's text: within the limit, in no script the
 * card does not use, each once, at most three.
 */
export function normaliseIdeas(raw: unknown, cardText: string): string[] {
  const isLatinCard = !OTHER_SCRIPT.test(cardText);
  const parsed = z.object({ ideas: z.array(z.unknown()) }).safeParse(raw);
  const lines = new Map<string, string>();
  for (const idea of parsed.data?.ideas ?? []) {
    const line = cardSceneSchema.safeParse({ line: idea }).data?.line;
    const isMixed = isLatinCard && line !== undefined && OTHER_SCRIPT.test(line);
    if (line && !isMixed && !lines.has(line.toLowerCase())) {
      lines.set(line.toLowerCase(), line);
    }
  }
  return [...lines.values()].slice(0, SCENE_LIMITS.ideas);
}
