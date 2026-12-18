import { z } from "zod";
import { identifier } from "./contracts.js";
import { calendarDate, PLAN_LIMITS } from "./plans.js";
import { PROGRESS_UNITS } from "./progress.js";
import { SKILL_LIMITS, SKILL_STATUSES, skillStrategySchema } from "./skills.js";

/**
 * The llmon assistant ("Ask llmon"): one helper on every signed-in page, spoken to or typed
 * to. It knows which page is open and offers that page's services: adding a skill, setting
 * the learning status of skills, building a plan for a goal, marking a session complete, or
 * opening another page. The model only proposes; the page carries the action out through
 * the normal API, so every action keeps its usual checks. Ported from assma's assistant:
 * same request parameters, limits and job flow, with llmon's pages and services.
 */

export const ASSISTANT_LIMITS = {
  message: 1000,
  history: 8,
  historyText: 1500,
  reply: 1500,
} as const;

export const ASSISTANT_LOCALES = ["en", "de"] as const;

/** What is on screen, derived from the address. */
export const ASSISTANT_PAGES = [
  "dashboard",
  "profile",
  "roles",
  "knowledge",
  "projects",
  "experience",
  "brief",
  "education",
  "progress",
  "materials",
  "account",
] as const;
export type AssistantPage = (typeof ASSISTANT_PAGES)[number];

/**
 * Before the Profile view, its Skills page was the page and target `skills`. Builds from then
 * may still send it while a new version rolls out. Drop this alias in the next release.
 */
const fromSkillsView = (value: unknown) => (value === "skills" ? "profile" : value);

export const assistantViewSchema = z.object({
  page: z.preprocess(fromSkillsView, z.enum(ASSISTANT_PAGES)),
  briefId: identifier.nullable().default(null),
});
export type AssistantView = { page: AssistantPage; briefId?: string | null };

/** Services a page can offer; the page that is open decides which ones exist. */
export const ASSISTANT_SERVICES = [
  "add_skill",
  "set_skill_status",
  "build_plan",
  "complete_session",
  "revise_plan",
] as const;
export type AssistantService = (typeof ASSISTANT_SERVICES)[number];

/** Pages the assistant may open. */
export const NAVIGATION_TARGETS = [
  "dashboard",
  "profile",
  "roles",
  "knowledge",
  "projects",
  "experience",
  "education",
  "progress",
  "materials",
  "account",
] as const;
export type NavigationTarget = (typeof NAVIGATION_TARGETS)[number];

/** A plan preview as the plan builder shows it, for the assistant to discuss and revise. */
export const assistantPlanSchema = z.object({
  goal: z.string().max(SKILL_LIMITS.name),
  weekGoal: z.string().max(PLAN_LIMITS.weekGoal).default(""),
  strategy: skillStrategySchema.nullable().default(null),
  sessions: z
    .array(
      z.object({
        title: z.string().max(PLAN_LIMITS.title),
        minutes: z.number().int().min(0).max(PLAN_LIMITS.maxPart),
        deliverable: z.string().max(PLAN_LIMITS.deliverable).default(""),
      }),
    )
    .max(PLAN_LIMITS.planSessions),
});
export type AssistantPlan = z.input<typeof assistantPlanSchema>;

/**
 * What the page knows that the server cannot: the learner's own calendar day, the period
 * Progress shows and, in the plan builder, the preview on screen (it exists only in the
 * browser until it is added).
 */
export const assistantContextSchema = z.object({
  /** The browser's local date, for this week's sessions. */
  today: calendarDate.nullable().default(null),
  plan: assistantPlanSchema.nullable().default(null),
  /** The period Progress shows, so answers use its figures. */
  period: z
    .object({ unit: z.enum(PROGRESS_UNITS), from: calendarDate })
    .nullable()
    .default(null),
});
export type AssistantContext = z.input<typeof assistantContextSchema>;

export const assistantTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(ASSISTANT_LIMITS.historyText),
});
export type AssistantTurn = z.infer<typeof assistantTurnSchema>;

export const assistantRequestSchema = z.object({
  message: z.string().trim().min(1, "required").max(ASSISTANT_LIMITS.message),
  locale: z.enum(ASSISTANT_LOCALES).default("en"),
  /** Spoken: the answer should be short enough to listen to. */
  voice: z.boolean().default(false),
  view: assistantViewSchema,
  services: z
    .array(z.enum(ASSISTANT_SERVICES))
    .max(ASSISTANT_SERVICES.length)
    .default([])
    .transform((list) => [...new Set(list)]),
  context: assistantContextSchema.default({}),
  /** This conversation so far, oldest first. */
  history: z.array(assistantTurnSchema).max(ASSISTANT_LIMITS.history).default([]),
});
export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
export type AssistantInput = z.input<typeof assistantRequestSchema>;

export const assistantActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("none") }),
  z.object({
    kind: z.literal("navigate"),
    target: z.preprocess(fromSkillsView, z.enum(NAVIGATION_TARGETS)),
  }),
  z.object({
    kind: z.literal("add_skill"),
    name: z.string().min(1).max(SKILL_LIMITS.name),
    status: z.enum(SKILL_STATUSES),
  }),
  z.object({
    kind: z.literal("set_skill_status"),
    skillIds: z.array(identifier).min(1),
    status: z.enum(SKILL_STATUSES),
  }),
  z.object({ kind: z.literal("build_plan"), skillId: identifier }),
  z.object({ kind: z.literal("complete_session"), sessionId: identifier }),
  z.object({
    kind: z.literal("revise_plan"),
    feedback: z.string().min(1).max(PLAN_LIMITS.feedback),
  }),
]);
export type AssistantAction = z.infer<typeof assistantActionSchema>;

export const assistantAnswerSchema = z.object({
  reply: z.string(),
  action: assistantActionSchema,
});
export type AssistantAnswer = z.infer<typeof assistantAnswerSchema>;

export const assistantJobSchema = z.object({
  id: z.string(),
  state: z.enum(["queued", "reading", "done", "failed"]),
  position: z.number().int().min(0),
  startedAt: z.string().datetime(),
  /** The reply as far as the model has written it. */
  partial: z.string(),
  answer: assistantAnswerSchema.nullable(),
  error: z.string().nullable(),
});
export type AssistantJob = z.infer<typeof assistantJobSchema>;

/** Control characters that have no place in text, keeping line breaks and tabs. */
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁦-⁩]/g;

/** One line: no control characters, single spaces. */
export function cleanLine(value: unknown, max: number): string {
  return typeof value === "string"
    ? value.replace(CONTROL, "").replace(/\s+/g, " ").trim().slice(0, max)
    : "";
}

/** Plain text with paragraphs: no control characters, at most one empty line in a row. */
export function cleanText(value: unknown, max: number): string {
  return typeof value === "string"
    ? value
        .replace(/\r\n?/g, "\n")
        .replace(CONTROL, "")
        .replace(/[ \t]+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
        .slice(0, max)
    : "";
}

/**
 * Splits finished sentences off a growing text, so a reply can be read aloud while it is
 * still being written. Punctuation only ends a sentence when whitespace follows.
 */
export function takeSentences(buffer: string): { sentences: string[]; rest: string } {
  const sentences: string[] = [];
  const pattern = /(?:[^.!?…\n]|[.!?…](?![\s"')\]]|$))+[.!?…]+["')\]]*\s+|[^\n]+\n+/g;
  let consumed = 0;
  for (const match of buffer.matchAll(pattern)) {
    if (match.index !== consumed) {
      break;
    }
    const sentence = match[0].trim();
    if (sentence) {
      sentences.push(sentence);
    }
    consumed += match[0].length;
  }
  return { sentences, rest: buffer.slice(consumed) };
}

/** Commands the assistant carries out at once, without the model. */
export type LocalIntent =
  { kind: "navigate"; target: NavigationTarget } | { kind: "theme" } | { kind: "clear" };

const OPEN = "(öffne |zeig |zum |zur |zu |geh zu |geh zum |geh zur |go to |open |show )?";
const INTENT_RULES: [RegExp, LocalIntent][] = [
  [
    new RegExp(`^${OPEN}(das |the |mein |my )?(dashboard|übersicht|overview)$`),
    { kind: "navigate", target: "dashboard" },
  ],
  [
    new RegExp(`^${OPEN}(das |the |mein |my )?(profil|profile)$`),
    { kind: "navigate", target: "profile" },
  ],
  [
    new RegExp(`^${OPEN}(die |meine |my )?(fähigkeiten|skills)$`),
    { kind: "navigate", target: "profile" },
  ],
  [new RegExp(`^${OPEN}(die |meine |my )?(rollen|roles)$`), { kind: "navigate", target: "roles" }],
  [
    new RegExp(`^${OPEN}(das |mein |my )?(wissen|knowledge)$`),
    { kind: "navigate", target: "knowledge" },
  ],
  [
    new RegExp(`^${OPEN}(die |meine |my )?(projekte|projects)$`),
    { kind: "navigate", target: "projects" },
  ],
  [
    new RegExp(`^${OPEN}(die |meine |my )?(erfahrung|experience)$`),
    { kind: "navigate", target: "experience" },
  ],
  [
    new RegExp(
      `^${OPEN}(den |the |mein |meinen |my )?(bildungsplan|lernplan|education plan|learning plan|plan)$`,
    ),
    { kind: "navigate", target: "education" },
  ],
  [
    new RegExp(`^${OPEN}(den |meinen |my )?(fortschritt|progress)$`),
    { kind: "navigate", target: "progress" },
  ],
  [
    new RegExp(`^${OPEN}(die |meine |my )?(materialien|materials|notizen|notes)$`),
    { kind: "navigate", target: "materials" },
  ],
  [
    new RegExp(`^${OPEN}(das |mein |my )?(konto|account)$`),
    { kind: "navigate", target: "account" },
  ],
  [
    /^(dunkel|hell|dunkler modus|heller modus|dark mode|light mode|switch theme|theme wechseln)$/,
    { kind: "theme" },
  ],
  [/^(gespräch leeren|chat leeren|clear (the )?(chat|conversation))$/, { kind: "clear" }],
];

/** A short spoken or typed command llmon understands without asking the model. */
export function localIntent(utterance: string): LocalIntent | null {
  const text = utterance
    .toLowerCase()
    .replace(/[.!?,;:"„“”]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text || text.split(" ").length > 5) {
    return null;
  }
  return INTENT_RULES.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}
