import {
  CARD_LIMITS,
  cardReviewSchema,
  cardSaveSchema,
  cardsCreateSchema,
  isPlausibleToday,
  reviewedCard,
  type Card,
} from "@llmon/shared";
import * as experience from "../experience/experience.repository.js";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import * as sessions from "../sessions/sessions.repository.js";
import * as skills from "../skills/skills.repository.js";
import * as repository from "./cards.repository.js";

/**
 * The learner's cards. Every session, skill and experience entry a card names must be the
 * learner's own; a stale or foreign id refuses the whole change. Only
 * `scenes.service.ts` sends a card to the model, when its learner asks for that.
 */

const invalidInput = () => new LlmonError(400, "invalid_input");

export const list = (account: Account): Promise<Card[]> => repository.list(account.id);

/** Adds cards, all or none; new cards are due at once. */
export async function create(account: Account, input: unknown): Promise<Card[]> {
  const { today, sessionId, cards } = cardsCreateSchema.parse(input);
  checkToday(today);
  if ((await repository.count(account.id)) + cards.length > CARD_LIMITS.cards) {
    throw new LlmonError(409, "card_limit");
  }
  const hasForeignSession = sessionId !== null && !(await sessions.find(account.id, sessionId));
  if (hasForeignSession) {
    throw invalidInput();
  }
  await checkLinks(account, cards);
  return repository.createMany(
    account.id,
    cards.map((card) => ({ ...card, scene: card.scene ?? null, sessionId, box: 0, due: today })),
  );
}

/** Changes a card's text and links; its session and schedule stay. */
export async function update(account: Account, id: string, input: unknown): Promise<Card> {
  const fields = cardSaveSchema.parse(input);
  if (!(await repository.find(account.id, id))) {
    throw notFound();
  }
  await checkLinks(account, [fields]);
  return found(await repository.update(account.id, id, fields));
}

export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  return { id };
}

/** Stores one quiz answer: when the card is due again. */
export async function review(account: Account, id: string, input: unknown): Promise<Card> {
  const { today, knew } = cardReviewSchema.parse(input);
  checkToday(today);
  const card = found(await repository.find(account.id, id));
  return found(await repository.update(account.id, id, reviewedCard(card, knew, today)));
}

function found(card: Card | null): Card {
  if (!card) {
    throw notFound();
  }
  return card;
}

function checkToday(today: string): void {
  if (!isPlausibleToday(today, new Date())) {
    throw invalidInput();
  }
}

async function checkLinks(
  account: Account,
  cards: readonly { skillId: string | null; experienceId: string | null }[],
): Promise<void> {
  const skillIds = [...new Set(cards.flatMap((card) => card.skillId ?? []))];
  const experienceIds = [...new Set(cards.flatMap((card) => card.experienceId ?? []))];
  const ownSkills = await skills.ownedIds(account.id, skillIds);
  const ownExperience = await experience.ownedIds(account.id, experienceIds);
  const hasForeignLink =
    skillIds.some((id) => !ownSkills.has(id)) || experienceIds.some((id) => !ownExperience.has(id));
  if (hasForeignLink) {
    throw invalidInput();
  }
}
