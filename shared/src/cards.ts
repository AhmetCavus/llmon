import { z } from "zod";
import {
  cardQuestionSchema,
  QUESTION_LIMITS,
  questionInputSchema,
  type CardQuestion,
  type QuestionState,
} from "./cardQuestions.js";
import { cardSceneSchema } from "./cardScenes.js";
import { identifier, isoTimestamp } from "./contracts.js";
import { addDays, calendarDate } from "./plans.js";
import { SKILL_COLORS, type SkillColor } from "./skills.js";

/**
 * Learning cards: a key and a description the learner wants to recall one from the other, made
 * in Focus or in Materials. Cards stay with the learner: one is sent to the model only when they
 * ask for memory lines for it (`cardScenes.ts`), and none is part of a conversation. A card can
 * have questions (`cardQuestions.ts`). The quiz and the schedule are decided here; the round
 * itself lives in the browser.
 */

export const CARD_LIMITS = {
  term: 200,
  description: 1_000,
  cards: 2_000,
  /** Cards added with one request, such as a pasted list. */
  batch: 100,
} as const;

/** Days until a card is due again after it was known; `box` counts how often in a row. */
export const CARD_INTERVALS = [1, 3, 7, 16, 35] as const;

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
  /** What the quiz asks instead of showing the key or the description. */
  questions: z.array(cardQuestionSchema),
  /** How often in a row the card was known when due; with questions, all of them each time. */
  box: z.number().int().min(0).max(CARD_INTERVALS.length),
  /** The learner's local date from which the card is due. */
  due: calendarDate,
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
  /** Left as they are when not mentioned. */
  questions: z.array(questionInputSchema).max(QUESTION_LIMITS.questions, "too_many").optional(),
});
export type CardSave = z.input<typeof cardSaveSchema>;

/** New cards, all or none; a card stays with the session it was made in. */
export const cardsCreateSchema = z.object({
  today: calendarDate,
  sessionId: identifier.nullable().default(null),
  cards: z.array(cardSaveSchema).min(1, "required").max(CARD_LIMITS.batch, "too_many"),
});
export type CardsCreate = z.input<typeof cardsCreateSchema>;

export const cardReviewSchema = z.object({
  today: calendarDate,
  knew: z.boolean(),
  /** The question that was asked, on a card with questions. */
  questionId: z.string().max(64).nullable().default(null),
});
export type CardReview = z.input<typeof cardReviewSchema>;

/** The colour a card is shown in: its own, else its skill's; null without either. */
export function cardColor(
  card: Pick<Card, "color" | "skillId">,
  skills: readonly { id: string; color: SkillColor }[],
): SkillColor | null {
  return card.color ?? skills.find((skill) => skill.id === card.skillId)?.color ?? null;
}

export const isDue = (card: Pick<Card, "due">, today: string): boolean => card.due <= today;

/**
 * When a card is due after an answer. Only a due card moves up, so practising early changes
 * nothing, and a card missed and then known in the same round stays due tomorrow.
 */
export function reviewedCard(
  card: Pick<Card, "box" | "due">,
  knew: boolean,
  today: string,
): Pick<Card, "box" | "due"> {
  if (!knew) {
    return { box: 0, due: addDays(today, 1) };
  }
  if (!isDue(card, today)) {
    return { box: card.box, due: card.due };
  }
  const box = Math.min(card.box + 1, CARD_INTERVALS.length);
  return { box, due: addDays(today, CARD_INTERVALS[box - 1]!) };
}

/**
 * A card with questions after one of them was answered. The card moves up when every question
 * was known since it last did; until then it is due the next day with another one. A question
 * missed stays missed until it is known on a day the card is due.
 */
export function answeredCard(
  card: Pick<Card, "box" | "due" | "questions">,
  questionId: string,
  knew: boolean,
  today: string,
): Pick<Card, "box" | "due" | "questions"> {
  const isDueNow = isDue(card, today);
  const stateAfter = ({ state }: CardQuestion): QuestionState =>
    !knew || (state === "missed" && !isDueNow) ? "missed" : "known";
  const questions = card.questions.map((question) =>
    question.id === questionId ? { ...question, state: stateAfter(question) } : question,
  );
  const isPassDone = questions.every(({ state }) => state === "known");
  if (knew && isDueNow && !isPassDone) {
    return { box: card.box, due: addDays(today, 1), questions };
  }
  const isNextPass = knew && isDueNow;
  return {
    ...reviewedCard(card, knew, today),
    questions: isNextPass
      ? questions.map((question) => ({ ...question, state: "open" as const }))
      : questions,
  };
}

/**
 * The question to ask of a card, null without any: a missed one, then one not asked in this
 * pass, then any. On a card that is not due, open ones come before missed ones, so practising
 * more on the same day brings new questions.
 */
export function nextQuestion(
  card: Pick<Card, "due" | "questions">,
  today: string,
  random: () => number = Math.random,
): CardQuestion | null {
  const first = (wanted: QuestionState) => card.questions.find(({ state }) => state === wanted);
  const waiting = isDue(card, today) ? (first("missed") ?? first("open")) : first("open");
  return waiting ?? card.questions[Math.floor(random() * card.questions.length)] ?? null;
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
// A quiz round

export type CardSide = "term" | "description";
export const QUIZ_HIDES = ["description", "term", "mixed"] as const;
export type QuizHide = (typeof QUIZ_HIDES)[number];
export type QuizEntry<T> = {
  card: T;
  hidden: CardSide;
  /** Asked instead of hiding a side; the same one when the card comes back in the round. */
  question: CardQuestion | null;
};

export type QuizRound<T> = {
  /** The cards still to be known; the first one is on screen. */
  queue: QuizEntry<T>[];
  total: number;
  /** Cards missed at least once, in the order they were first missed. */
  missed: QuizEntry<T>[];
};

/** The items in random order. `random` is `Math.random` or a stub. */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const order = [...items];
  for (let last = order.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));
    [order[last], order[other]] = [order[other]!, order[last]!];
  }
  return order;
}

/** The cards in random order, each with the side it hides and the question it asks. */
export function startRound<T>(
  cards: readonly T[],
  hide: QuizHide,
  random: () => number = Math.random,
  ask: (card: T) => CardQuestion | null = () => null,
): QuizRound<T> {
  const order = shuffled(cards, random);
  const sideOf = (): CardSide =>
    hide === "mixed" ? (random() < 0.5 ? "term" : "description") : hide;
  return {
    queue: order.map((card) => ({ card, hidden: sideOf(), question: ask(card) })),
    total: cards.length,
    missed: [],
  };
}

/** Answers the first card: a known one leaves the round, a missed one goes to its end. */
export function answerRound<T>(round: QuizRound<T>, knew: boolean): QuizRound<T> {
  const [entry, ...others] = round.queue;
  if (!entry) {
    return round;
  }
  if (knew) {
    return { ...round, queue: others };
  }
  const missed = round.missed.includes(entry) ? round.missed : [...round.missed, entry];
  return { ...round, queue: [...others, entry], missed };
}
