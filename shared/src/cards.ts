import { z } from "zod";
import { cardSceneSchema } from "./cardScenes.js";
import { identifier, isoTimestamp } from "./contracts.js";
import { calendarDate } from "./plans.js";
import { scheduleFields } from "./repetition.js";
import { SKILL_COLORS, type SkillColor } from "./skills.js";

/**
 * Learning cards: a key and a description the learner wants to recall one from the other, made
 * in Focus or in Materials. Cards stay with the learner: one is sent to the model only when they
 * ask for memory lines for it (`cardScenes.ts`), and none is part of a conversation. When a card
 * is due and the round it is shown in are decided in `repetition.ts`.
 */

export const CARD_LIMITS = {
  term: 200,
  description: 1_000,
  cards: 2_000,
  /** Cards added with one request, such as a pasted list. */
  batch: 100,
} as const;

export const cardSchema = z.object({
  id: identifier,
  /** Shown as "Key"; `key` is llmon's word for normalised names. */
  term: z.string(),
  description: z.string(),
  sessionId: identifier.nullable(),
  skillId: identifier.nullable(),
  /** The experience entry in which the learner used it. */
  experienceId: identifier.nullable(),
  /** The colour the learner chose; null follows the skill (`cardColor`). */
  color: z.enum(SKILL_COLORS).nullable(),
  /** What helps the learner to remember it. */
  scene: cardSceneSchema.nullable(),
  ...scheduleFields,
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type Card = z.infer<typeof cardSchema>;

export const cardSaveSchema = z.object({
  term: z.string().trim().min(1, "required").max(CARD_LIMITS.term, "too_long"),
  description: z.string().trim().min(1, "required").max(CARD_LIMITS.description, "too_long"),
  skillId: identifier.nullable().default(null),
  experienceId: identifier.nullable().default(null),
  color: z.enum(SKILL_COLORS).nullable().default(null),
  /** Left as it is when not mentioned. */
  scene: cardSceneSchema.nullable().optional(),
});
export type CardSave = z.input<typeof cardSaveSchema>;

/** New cards, all or none; a card stays with the session it was made in. */
export const cardsCreateSchema = z.object({
  today: calendarDate,
  sessionId: identifier.nullable().default(null),
  cards: z.array(cardSaveSchema).min(1, "required").max(CARD_LIMITS.batch, "too_many"),
});
export type CardsCreate = z.input<typeof cardsCreateSchema>;

/** The colour a card is shown in: its own, else its skill's; null without either. */
export function cardColor(
  card: Pick<Card, "color" | "skillId">,
  skills: readonly { id: string; color: SkillColor }[],
): SkillColor | null {
  return card.color ?? skills.find((skill) => skill.id === card.skillId)?.color ?? null;
}

// ---------------------------------------------------------------------------------------
// Pasted lists

/** Where a key ends and its description begins, the clearest sign first. */
const SEPARATORS = [/\t+/, /\s+[-–—]\s+/, /:\s+/];

/**
 * Reads one card per line, `key – description`. Lines without a separator, or too long for a
 * card, are returned in `rest`, so nothing pasted is lost.
 */
export function parseCards(text: string): {
  cards: { term: string; description: string }[];
  rest: string[];
} {
  const cards: { term: string; description: string }[] = [];
  const rest: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      continue;
    }
    const found = SEPARATORS.map((separator) => separator.exec(line)).find((match) => match);
    const parsed = cardSaveSchema.safeParse({
      term: found ? line.slice(0, found.index) : "",
      description: found ? line.slice(found.index + found[0].length) : "",
    });
    if (parsed.success && cards.length < CARD_LIMITS.batch) {
      cards.push({ term: parsed.data.term, description: parsed.data.description });
    } else {
      rest.push(line);
    }
  }
  return { cards, rest };
}

// ---------------------------------------------------------------------------------------
// Learning them

export type CardSide = "term" | "description";
export const CARD_HIDES = ["description", "term", "mixed"] as const;
export type CardHide = (typeof CARD_HIDES)[number];
/** A card in a round, with the side to recall. */
export type CardEntry<T = Card> = { card: T; hidden: CardSide };

/** The cards with the side each hides; `mixed` picks one at random for each. */
export function cardEntries<T>(
  cards: readonly T[],
  hide: CardHide,
  random: () => number = Math.random,
): CardEntry<T>[] {
  const sideOf = (): CardSide =>
    hide === "mixed" ? (random() < 0.5 ? "term" : "description") : hide;
  return cards.map((card) => ({ card, hidden: sideOf() }));
}
