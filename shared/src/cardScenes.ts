import { z } from "zod";

/**
 * Memory scenes: a line and a simple drawing that translate a learning card into something
 * familiar. The model describes a drawing as shapes with numbers; the rules here decide which
 * of them llmon draws. Markup, text, links and colours from a model never get through.
 */

export const SCENE_LIMITS = {
  line: 120,
  /** What an idea wants drawn, and the learner's wish for a change. */
  brief: 200,
  ideas: 3,
  groups: 4,
  shapes: 24,
  /** Fewer valid shapes than this are no picture. */
  minShapes: 2,
  path: 400,
} as const;

export const SCENE_MOTIONS = ["still", "breathe", "drift", "sway", "circle"] as const;
/** Colour roles, filled in from the card's colour. */
export const SCENE_COLORS = ["main", "soft", "deep", "light"] as const;
/** The numbers each shape needs, on a grid of 100 by 100 with y pointing down. */
export const SCENE_SHAPES = {
  circle: ["cx", "cy", "r"],
  ellipse: ["cx", "cy", "rx", "ry"],
  rect: ["x", "y", "width", "height", "rx"],
  line: ["x1", "y1", "x2", "y2"],
  path: [],
} as const;
export type SceneShapeKind = keyof typeof SCENE_SHAPES;

const kinds = Object.keys(SCENE_SHAPES) as [SceneShapeKind, ...SceneShapeKind[]];
const paint = z.enum([...SCENE_COLORS, "none"]);
/** Drawing commands and numbers only, beginning with a move. */
const PATH = /^[Mm][MLHVCSQTAZmlhvcsqtaz\d\s,.-]*$/;

export const sceneShapeSchema = z
  .object({
    kind: z.enum(kinds),
    numbers: z.array(z.number().min(-20).max(120)).max(5),
    path: z.string().max(SCENE_LIMITS.path),
    fill: paint,
    stroke: paint,
    /** Line width. */
    width: z.number().min(0).max(12),
  })
  .refine(({ kind, numbers, path }) =>
    kind === "path" ? PATH.test(path) : numbers.length === SCENE_SHAPES[kind].length,
  )
  .refine(({ kind, numbers }) => {
    const sizes = numbers.slice(2, 4);
    return kind === "line" || kind === "path" || sizes.every((size) => size > 0);
  })
  .refine(({ kind, fill, stroke, width }) => {
    const isStroked = stroke !== "none" && width > 0;
    return isStroked || (fill !== "none" && kind !== "line");
  });
export type SceneShape = z.infer<typeof sceneShapeSchema>;

const groupSchema = z.object({
  motion: z.enum(SCENE_MOTIONS),
  shapes: z.array(sceneShapeSchema).min(1),
});
export const sceneDrawingSchema = z
  .object({ groups: z.array(groupSchema).min(1).max(SCENE_LIMITS.groups) })
  .refine(({ groups }) => {
    const count = groups.reduce((sum, group) => sum + group.shapes.length, 0);
    return count >= SCENE_LIMITS.minShapes && count <= SCENE_LIMITS.shapes;
  });
export type SceneDrawing = z.infer<typeof sceneDrawingSchema>;

export const cardSceneSchema = z.object({
  line: z.string().trim().min(1).max(SCENE_LIMITS.line),
  drawing: sceneDrawingSchema.nullable(),
});
export type CardScene = z.infer<typeof cardSceneSchema>;

const record = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export type SceneIdea = { line: string; brief: string };

/** The usable ideas of an answer: within the limits, each line once, at most three. */
export function normaliseIdeas(raw: unknown): SceneIdea[] {
  const ideas = new Map<string, SceneIdea>();
  for (const entry of list(record(raw).ideas)) {
    const { line, brief } = record(entry);
    const text = typeof line === "string" ? line.trim() : "";
    const wanted = typeof brief === "string" ? brief.trim().slice(0, SCENE_LIMITS.brief) : "";
    const isUsable = text !== "" && text.length <= SCENE_LIMITS.line && wanted !== "";
    const key = text.toLowerCase();
    if (isUsable && !ideas.has(key) && ideas.size < SCENE_LIMITS.ideas) {
      ideas.set(key, { line: text, brief: wanted });
    }
  }
  return [...ideas.values()];
}

/** The drawing of an answer without its invalid shapes, or null when too little is left. */
export function normaliseDrawing(raw: unknown): SceneDrawing | null {
  let left: number = SCENE_LIMITS.shapes;
  const groups: SceneDrawing["groups"] = [];
  for (const entry of list(record(raw).groups).slice(0, SCENE_LIMITS.groups)) {
    const { motion, shapes } = record(entry);
    const valid = list(shapes)
      .flatMap((shape) => sceneShapeSchema.safeParse(shape).data ?? [])
      .slice(0, left);
    left -= valid.length;
    if (valid.length > 0) {
      const known = SCENE_MOTIONS.find((name) => name === motion);
      groups.push({ motion: known ?? "still", shapes: valid });
    }
  }
  return sceneDrawingSchema.safeParse({ groups }).data ?? null;
}
