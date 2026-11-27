import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";
import { skillKey } from "./skills.js";

/**
 * The learner's experience entries: positions and projects llmon cites as evidence when it
 * compares a project brief with the learner's skills.
 */

export const EXPERIENCE_LIMITS = {
  organization: 120,
  role: 120,
  description: 3500,
  skill: 60,
  skillsPerEntry: 40,
  entries: 100,
} as const;

const text = (max: number) => z.string().trim().max(max, "too_long");

/** A calendar month, "YYYY-MM". Experience needs no finer dates. */
export const yearMonthSchema = z
  .string()
  .regex(/^(19[5-9]\d|20\d\d)-(0[1-9]|1[0-2])$/, "invalid_month");
export type YearMonth = z.infer<typeof yearMonthSchema>;

/** Names kept once each, compared like skill names (case, spacing and accents ignored). */
export function uniqueNames(names: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of names) {
    const trimmed = name.replace(/\s+/g, " ").trim();
    const key = skillKey(trimmed);
    if (key && !seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export const EXPERIENCE_SOURCES = ["cv", "manual"] as const;
export type ExperienceSource = (typeof EXPERIENCE_SOURCES)[number];

export const experienceInputSchema = z
  .object({
    organization: text(EXPERIENCE_LIMITS.organization).default(""),
    role: text(EXPERIENCE_LIMITS.role).default(""),
    start: yearMonthSchema.nullable().default(null),
    end: yearMonthSchema.nullable().default(null),
    ongoing: z.boolean().default(false),
    description: text(EXPERIENCE_LIMITS.description).default(""),
    skills: z
      .array(text(EXPERIENCE_LIMITS.skill))
      .max(EXPERIENCE_LIMITS.skillsPerEntry * 2)
      .default([])
      .transform((skills) => uniqueNames(skills).slice(0, EXPERIENCE_LIMITS.skillsPerEntry)),
  })
  .refine((entry) => entry.organization || entry.role, {
    message: "required",
    path: ["organization"],
  })
  .refine((entry) => !entry.start || !entry.end || entry.end >= entry.start, {
    message: "end_before_start",
    path: ["end"],
  })
  .transform((entry) => (entry.ongoing ? { ...entry, end: null } : entry));
export type ExperienceInput = z.input<typeof experienceInputSchema>;

export const experienceSchema = z.object({
  id: identifier,
  organization: z.string(),
  role: z.string(),
  start: yearMonthSchema.nullable(),
  end: yearMonthSchema.nullable(),
  ongoing: z.boolean(),
  description: z.string(),
  skills: z.array(z.string()),
  source: z.enum(EXPERIENCE_SOURCES),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type Experience = z.infer<typeof experienceSchema>;

/** Newest first: ongoing entries, then by end and start month. */
export function sortExperience<T extends Pick<Experience, "start" | "end" | "ongoing">>(
  entries: readonly T[],
): T[] {
  const end = (entry: T) => (entry.ongoing ? "9999-99" : (entry.end ?? entry.start ?? ""));
  return [...entries].sort(
    (a, b) => end(b).localeCompare(end(a)) || (b.start ?? "").localeCompare(a.start ?? ""),
  );
}
