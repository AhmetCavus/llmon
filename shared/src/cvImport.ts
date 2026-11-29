import { z } from "zod";
import {
  EXPERIENCE_LIMITS,
  experienceInputSchema,
  uniqueNames,
  yearMonthSchema,
  type Experience,
  type YearMonth,
} from "./experience.js";
import { JOB_ERRORS, JOB_STATES } from "./model.js";
import { findSkill, SKILL_LIMITS, skillKey, type Skill } from "./skills.js";

/**
 * Importing a CV, ported from assma: the browser extracts the text, the API asks the model
 * for suggestions in a background job, and the learner reviews them and saves a selection.
 */

export const CV_IMPORT_LIMITS = {
  /** Long CVs are read in parts, so the limit is about time, not the model's context. */
  text: 100_000,
  /** One part stays well inside a model context: about 3,000–3,500 tokens. */
  partChars: 12_000,
  /** Repeated at the start of the next part, so a position cut at a boundary is seen whole. */
  overlapChars: 800,
  minText: 80,
  fileBytes: 10 * 1024 * 1024,
  quote: 300,
  skills: 150,
} as const;

export const cvImportRequestSchema = z.object({
  text: z
    .string()
    .transform((value) =>
      value
        .replace(/\r\n?/g, "\n")
        .replace(/[ \t]+\n/g, "\n")
        .trim(),
    )
    .pipe(
      z.string().min(CV_IMPORT_LIMITS.minText, "too_short").max(CV_IMPORT_LIMITS.text, "too_long"),
    ),
});
export type CvImportRequest = z.input<typeof cvImportRequestSchema>;

/** An experience entry as the model read it, with the CV passage it came from. */
export const experienceSuggestionSchema = z.object({
  organization: z.string(),
  role: z.string(),
  start: yearMonthSchema.nullable(),
  end: yearMonthSchema.nullable(),
  ongoing: z.boolean(),
  description: z.string(),
  skills: z.array(z.string()),
  quote: z.string(),
});
export type ExperienceSuggestion = z.infer<typeof experienceSuggestionSchema>;

export const skillSuggestionSchema = z.object({ name: z.string(), quote: z.string() });
export type SkillSuggestion = z.infer<typeof skillSuggestionSchema>;

export const cvSuggestionsSchema = z.object({
  experience: z.array(experienceSuggestionSchema),
  skills: z.array(skillSuggestionSchema),
});
export type CvSuggestions = z.infer<typeof cvSuggestionsSchema>;

export const cvImportJobSchema = z.object({
  id: z.string(),
  state: z.enum(JOB_STATES),
  /** Jobs ahead of this one while queued. */
  position: z.number().int().min(0),
  /** Entries recognised so far while reading. */
  found: z.number().int().min(0),
  /** The part being read (1-based) and how many parts the CV was split into. */
  part: z.number().int().min(0),
  parts: z.number().int().min(1),
  startedAt: z.string().datetime(),
  suggestions: cvSuggestionsSchema.nullable(),
  error: z.enum(JOB_ERRORS).nullable(),
});
export type CvImportJob = z.infer<typeof cvImportJobSchema>;

/** The reviewed selection: only this is saved. */
export const cvImportApplySchema = z.object({
  experience: z.array(experienceInputSchema).max(EXPERIENCE_LIMITS.entries),
  skills: z
    .array(z.object({ name: z.string().trim().min(1).max(SKILL_LIMITS.name) }))
    .max(CV_IMPORT_LIMITS.skills),
});
export type CvImportApply = z.input<typeof cvImportApplySchema>;

export const cvImportAppliedSchema = z.object({
  experience: z.number().int(),
  /** Skills added as new, needing review. */
  added: z.number().int(),
  /** Existing skills that gained evidence. */
  updated: z.number().int(),
});
export type CvImportApplied = z.infer<typeof cvImportAppliedSchema>;

// ---------------------------------------------------------------------------------------
// Normalising what the model returns. Everything here treats model output as untrusted.

const ONGOING =
  /^(present|current|now|today|ongoing|heute|aktuell|laufend|derzeit|jetzt|bis heute|seit)$/i;

const MONTH_NAMES = [
  ["jan"],
  ["feb"],
  ["mar", "mär", "maer"],
  ["apr"],
  ["may", "mai"],
  ["jun"],
  ["jul"],
  ["aug"],
  ["sep"],
  ["oct", "okt"],
  ["nov"],
  ["dec", "dez"],
];

/** Reads "2023-04", "04/2023", "4.2023", "April 2023" or "2023" as a month; null if unreadable. */
export function readMonth(value: string, edge: "start" | "end"): YearMonth | null {
  const text = value.trim().toLowerCase();
  const year = (digits: string) =>
    Number(digits) >= 1950 && Number(digits) <= 2099 ? digits : null;
  const pad = (month: number) => String(month).padStart(2, "0");
  let match = /^(\d{4})[-/.](\d{1,2})$/.exec(text);
  if (match && year(match[1]!) && Number(match[2]) >= 1 && Number(match[2]) <= 12) {
    return yearMonthSchema.parse(`${match[1]}-${pad(Number(match[2]))}`);
  }
  match = /^(\d{1,2})\s*[-/.]\s*(\d{4})$/.exec(text);
  if (match && year(match[2]!) && Number(match[1]) >= 1 && Number(match[1]) <= 12) {
    return yearMonthSchema.parse(`${match[2]}-${pad(Number(match[1]))}`);
  }
  match = /^([a-zäé]+)\.?\s+(\d{4})$/.exec(text);
  if (match && year(match[2]!)) {
    const month = MONTH_NAMES.findIndex((names) =>
      names.some((name) => match![1]!.startsWith(name)),
    );
    if (month >= 0) {
      return yearMonthSchema.parse(`${match[2]}-${pad(month + 1)}`);
    }
  }
  match = /^(\d{4})$/.exec(text);
  if (match && year(match[1]!)) {
    return yearMonthSchema.parse(`${match[1]}-${edge === "start" ? "01" : "12"}`);
  }
  return null;
}

const clip = (value: unknown, max: number) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

const rawExperience = z
  .object({
    organization: z.unknown(),
    role: z.unknown(),
    start: z.unknown(),
    end: z.unknown(),
    description: z.unknown(),
    skills: z.unknown(),
    quote: z.unknown(),
  })
  .partial();

const rawSuggestions = z
  .object({
    experience: z.array(z.unknown()).default([]),
    skills: z.array(z.unknown()).default([]),
  })
  .partial();

const comparable = (value: string) => value.toLowerCase().replace(/\s+/g, " ").trim();

const words = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}+#]+/u)
    .filter((word) => word.length >= 3);

/**
 * Whether the CV text mentions a value: as a whole (ignoring case and spacing), by skill key
 * ("Jetpack Compose" matches "jetpack-compose"), or through one of its words of three or
 * more letters ("camera APIs" for a CV about "camera features"). A name with nothing in the
 * text, such as an invented technology, is not mentioned.
 */
function mentioned(text: string, value: string): boolean {
  if (!value) {
    return false;
  }
  if (comparable(text).includes(comparable(value))) {
    return true;
  }
  const key = skillKey(value);
  if (key.length >= 2 && skillKey(text).includes(key)) {
    return true;
  }
  const inText = new Set(words(text));
  return words(value).some((word) => inText.has(word));
}

/** A year the period claims must appear in the text; otherwise the date is dropped. */
const yearInText = (text: string, month: YearMonth | null) =>
  month !== null && text.includes(month.slice(0, 4)) ? month : null;

/**
 * Turns the model's JSON for one part into suggestions within llmon's limits. Anything the
 * part's text does not contain is dropped: organisations, years and skills the model may
 * have invented. Quotes not found in the text are cleared.
 */
export function normaliseSuggestions(raw: unknown, partText: string): CvSuggestions {
  const parsed = rawSuggestions.safeParse(raw);
  const data = parsed.success ? parsed.data : {};
  const experience: ExperienceSuggestion[] = [];
  for (const item of data.experience ?? []) {
    const entry = rawExperience.safeParse(item);
    if (!entry.success) {
      continue;
    }
    const value = entry.data;
    const organizationText = clip(value.organization, EXPERIENCE_LIMITS.organization);
    const roleText = clip(value.role, EXPERIENCE_LIMITS.role);
    const organization = mentioned(partText, organizationText) ? organizationText : "";
    const role = mentioned(partText, roleText) ? roleText : "";
    if (!organization && !role) {
      continue;
    }
    const startText = clip(value.start, 40);
    const endText = clip(value.end, 40);
    const ongoing = ONGOING.test(endText);
    const skills = Array.isArray(value.skills)
      ? uniqueNames(
          value.skills
            .filter((skill): skill is string => typeof skill === "string")
            .map((skill) => clip(skill, EXPERIENCE_LIMITS.skill))
            .filter((skill) => mentioned(partText, skill)),
        ).slice(0, EXPERIENCE_LIMITS.skillsPerEntry)
      : [];
    const quote = clip(value.quote, CV_IMPORT_LIMITS.quote);
    const start = yearInText(partText, readMonth(startText, "start"));
    const end = ongoing ? null : yearInText(partText, readMonth(endText, "end"));
    experience.push({
      organization,
      role,
      start,
      end: start && end && end < start ? null : end,
      ongoing,
      description:
        typeof value.description === "string"
          ? value.description.trim().slice(0, EXPERIENCE_LIMITS.description)
          : "",
      skills,
      quote: mentioned(partText, quote) ? quote : "",
    });
    if (experience.length >= EXPERIENCE_LIMITS.entries) {
      break;
    }
  }
  const skills: SkillSuggestion[] = [];
  const seen = new Set<string>();
  for (const item of data.skills ?? []) {
    const value = z.object({ name: z.unknown(), quote: z.unknown() }).partial().safeParse(item);
    if (!value.success) {
      continue;
    }
    const name = clip(value.data.name, SKILL_LIMITS.name);
    const key = skillKey(name);
    if (!key || seen.has(key) || !mentioned(partText, name)) {
      continue;
    }
    seen.add(key);
    const quote = clip(value.data.quote, CV_IMPORT_LIMITS.quote);
    skills.push({ name, quote: mentioned(partText, quote) ? quote : "" });
    if (skills.length >= CV_IMPORT_LIMITS.skills) {
      break;
    }
  }
  return { experience, skills };
}

// ---------------------------------------------------------------------------------------
// Long CVs: split into parts, read part by part, then merge.

/**
 * Splits a CV into parts of at most `max` characters, preferring blank lines, then line
 * breaks, then spaces as boundaries. Each later part starts with the last `overlap`
 * characters of the previous one (from a line start where possible).
 */
export function splitCvText(
  text: string,
  max: number = CV_IMPORT_LIMITS.partChars,
  overlap: number = CV_IMPORT_LIMITS.overlapChars,
): string[] {
  if (text.length <= max) {
    return [text];
  }
  const parts: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(text.length, start + max);
    if (end < text.length) {
      const window = text.slice(start + Math.floor(max / 2), end);
      const cut = [
        window.lastIndexOf("\n\n"),
        window.lastIndexOf("\n"),
        window.lastIndexOf(" "),
      ].find((index) => index >= 0);
      if (cut !== undefined) {
        end = start + Math.floor(max / 2) + cut + 1;
      }
    }
    parts.push(text.slice(start, end).trim());
    if (end >= text.length) {
      break;
    }
    let next = Math.max(end - overlap, start + 1);
    const lineStart = text.indexOf("\n", next);
    if (lineStart >= 0 && lineStart < end) {
      next = lineStart + 1;
    }
    start = next;
  }
  return parts.filter(Boolean);
}

const organizationKey = (value: string) =>
  value
    .toLowerCase()
    .replace(/\b(gmbh|ag|se|kg|ltd|inc|llc|co)\b\.?/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

function sameEntry(a: ExperienceSuggestion, b: ExperienceSuggestion): boolean {
  if (organizationKey(a.organization) !== organizationKey(b.organization)) {
    return false;
  }
  if (a.start && b.start) {
    return a.start === b.start;
  }
  return a.role.trim().toLowerCase() === b.role.trim().toLowerCase();
}

/** Merges the suggestions of several parts; an entry seen twice keeps the fuller details. */
export function mergeSuggestions(list: readonly CvSuggestions[]): CvSuggestions {
  const experience: ExperienceSuggestion[] = [];
  for (const suggestions of list) {
    for (const entry of suggestions.experience) {
      const index = experience.findIndex((existing) => sameEntry(existing, entry));
      if (index < 0) {
        if (experience.length < EXPERIENCE_LIMITS.entries) {
          experience.push(entry);
        }
        continue;
      }
      const existing = experience[index]!;
      experience[index] = {
        organization: existing.organization || entry.organization,
        role: existing.role || entry.role,
        start: existing.start ?? entry.start,
        end: existing.end ?? entry.end,
        ongoing: existing.ongoing || entry.ongoing,
        description:
          entry.description.length > existing.description.length
            ? entry.description
            : existing.description,
        skills: uniqueNames([...existing.skills, ...entry.skills]).slice(
          0,
          EXPERIENCE_LIMITS.skillsPerEntry,
        ),
        quote: existing.quote || entry.quote,
      };
    }
  }
  const skills: SkillSuggestion[] = [];
  const seen = new Set<string>();
  // Skills used in an entry are suggested too, so the learner can keep them on their own.
  const named = list.flatMap((suggestions) => [
    ...suggestions.skills,
    ...suggestions.experience.flatMap((entry) =>
      entry.skills.map((name) => ({ name, quote: entry.quote })),
    ),
  ]);
  for (const skill of named) {
    const key = skillKey(skill.name);
    if (key && !seen.has(key) && skills.length < CV_IMPORT_LIMITS.skills) {
      seen.add(key);
      skills.push(skill);
    }
  }
  return { experience, skills };
}

/** Whether a suggested skill already exists in the profile, by name or alias. */
export function presentSkill<T extends Pick<Skill, "name" | "aliases">>(
  suggestion: Pick<SkillSuggestion, "name">,
  skills: readonly T[],
): T | undefined {
  return findSkill(skills, suggestion.name);
}

/** A suggestion matching an existing entry: same organisation (ignoring case) and start. */
export function isKnownExperience(
  suggestion: Pick<ExperienceSuggestion, "organization" | "start">,
  existing: readonly Pick<Experience, "organization" | "start">[],
): boolean {
  return existing.some(
    (entry) =>
      organizationKey(entry.organization) === organizationKey(suggestion.organization) &&
      (suggestion.start === null || entry.start === suggestion.start),
  );
}

/** The input to save a suggested entry as it is. */
export function suggestionInput(suggestion: ExperienceSuggestion) {
  return {
    organization: suggestion.organization,
    role: suggestion.role,
    start: suggestion.start,
    end: suggestion.ongoing ? null : suggestion.end,
    ongoing: suggestion.ongoing,
    description: suggestion.description,
    skills: suggestion.skills,
  };
}
