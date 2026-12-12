import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";
import { ROLE_LIMITS } from "./roles.js";
import { SKILL_LIMITS, skillKey } from "./skills.js";

/**
 * Materials: what a learner keeps while working, made in Focus or in the Materials view. In
 * this version a material is a note; `focus-media` adds further kinds. Materials stay with the
 * learner: they are never sent to a model or the assistant.
 */

export const MATERIAL_KINDS = ["note"] as const;
export type MaterialKind = (typeof MATERIAL_KINDS)[number];

export const MATERIAL_LIMITS = {
  label: 120,
  text: 10_000,
  tags: 10,
  tag: 30,
  materials: 2_000,
  /** Pages of one note, the size of one page as stored, and all pages of a learner. */
  pages: 20,
  pageBytes: 2_000_000,
  storedBytes: 250_000_000,
  /** The longest side of a page in pixels. */
  pageEdge: 2_200,
  /** Materials assigned in one step, such as when a focus is finished. */
  assign: 200,
} as const;

/** The comparison of tags: without case, spacing or accents, as for skill names. */
export function tagKey(name: string): string {
  return skillKey(name);
}

export const materialTagSchema = z.object({
  /** The spelling the learner first used. */
  name: z.string(),
  /** `tagKey(name)`, for uniqueness and filtering. */
  key: z.string(),
});
export type MaterialTag = z.infer<typeof materialTagSchema>;

const pageSide = z.number().int().min(1).max(MATERIAL_LIMITS.pageEdge);

/** A page of a note: a photo or a page of a PDF. Its picture is read on its own. */
export const materialPageSchema = z.object({ id: identifier, width: pageSide, height: pageSide });
export type MaterialPage = z.infer<typeof materialPageSchema>;

/** A page as the browser sends it: a JPEG, as base64. */
export const materialPageSaveSchema = z.object({
  data: z
    .string()
    .max(Math.ceil(MATERIAL_LIMITS.pageBytes / 3) * 4, "too_long")
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, "invalid_data"),
  width: pageSide,
  height: pageSide,
});
export type MaterialPageSave = z.input<typeof materialPageSaveSchema>;

export const materialPageImageSchema = z.object({ id: identifier, data: z.string() });

export const materialSchema = z.object({
  id: identifier,
  kind: z.enum(MATERIAL_KINDS),
  label: z.string(),
  text: z.string(),
  tags: z.array(materialTagSchema),
  sessionId: identifier.nullable(),
  /** The title and date of the session it was made in, read by the server for showing. */
  session: z.object({ title: z.string(), date: z.string() }).nullable().default(null),
  skillIds: z.array(identifier),
  roleIds: z.array(identifier),
  /** In the order they were added. */
  pages: z.array(materialPageSchema).default([]),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type Material = z.infer<typeof materialSchema>;

const tagName = z
  .string()
  .transform((value) => value.replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1, "required").max(MATERIAL_LIMITS.tag, "too_long"));

/**
 * A material as the learner saves it. `sessionId` counts only when the material is created:
 * a material stays with the session it was made in.
 */
export const materialSaveSchema = z.object({
  kind: z.enum(MATERIAL_KINDS).default("note"),
  label: z.string().trim().min(1, "required").max(MATERIAL_LIMITS.label, "too_long"),
  text: z.string().max(MATERIAL_LIMITS.text, "too_long").default(""),
  tags: z.array(tagName).max(MATERIAL_LIMITS.tags, "too_many").default([]),
  sessionId: identifier.nullable().default(null),
  skillIds: z.array(identifier).max(SKILL_LIMITS.skills, "too_many").default([]),
  roleIds: z.array(identifier).max(ROLE_LIMITS.roles, "too_many").default([]),
});
export type MaterialSave = z.input<typeof materialSaveSchema>;

/** Adds skills and roles to several materials at once; what they already have stays. */
export const materialAssignSchema = z.object({
  ids: z.array(identifier).min(1, "required").max(MATERIAL_LIMITS.assign, "too_many"),
  skillIds: z.array(identifier).max(SKILL_LIMITS.skills, "too_many").default([]),
  roleIds: z.array(identifier).max(ROLE_LIMITS.roles, "too_many").default([]),
});
export type MaterialAssign = z.input<typeof materialAssignSchema>;

export const materialsAssignedSchema = z.object({ ids: z.array(identifier) });

/**
 * The tags a material keeps: each once, in the order given, in the spelling the learner
 * already uses for that tag (`known`), else as typed.
 */
export function mergeTags(names: readonly string[], known: readonly MaterialTag[]): MaterialTag[] {
  const spelling = new Map(known.map((tag) => [tag.key, tag.name]));
  const seen = new Set<string>();
  const result: MaterialTag[] = [];
  for (const raw of names) {
    const typed = raw.replace(/\s+/g, " ").trim();
    const key = tagKey(typed);
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push({ name: spelling.get(key) ?? typed, key });
  }
  return result;
}

/** Every tag the learner uses, once each, by name. */
export function learnerTags(materials: readonly Pick<Material, "tags">[]): MaterialTag[] {
  const byKey = new Map<string, MaterialTag>();
  for (const material of materials) {
    for (const tag of material.tags) {
      if (!byKey.has(tag.key)) {
        byKey.set(tag.key, tag);
      }
    }
  }
  return [...byKey.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );
}

/** The learner's tags that start like `typed`, leaving out those already chosen. */
export function suggestTags(
  known: readonly MaterialTag[],
  typed: string,
  chosen: readonly string[],
): MaterialTag[] {
  const start = tagKey(typed);
  if (!start) {
    return [];
  }
  const taken = new Set(chosen.map(tagKey));
  return known.filter((tag) => tag.key.startsWith(start) && !taken.has(tag.key));
}

export type MaterialFilters = { skillId?: string; roleId?: string; tag?: string };

/** The materials matching every given filter; `tag` is compared as a tag key. */
export function filterMaterials<T extends Pick<Material, "skillIds" | "roleIds" | "tags">>(
  materials: readonly T[],
  filters: MaterialFilters,
): T[] {
  const tag = filters.tag ? tagKey(filters.tag) : "";
  return materials.filter((material) => {
    const matchesSkill = !filters.skillId || material.skillIds.includes(filters.skillId);
    const matchesRole = !filters.roleId || material.roleIds.includes(filters.roleId);
    const matchesTag = !tag || material.tags.some((entry) => entry.key === tag);
    return matchesSkill && matchesRole && matchesTag;
  });
}
