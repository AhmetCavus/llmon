import { createHash } from "node:crypto";
import { Types } from "mongoose";
import * as cards from "../cards/cards.repository.js";
import * as questions from "./questions.repository.js";

/** The same id each time, so a move that was interrupted can run again without doubles. */
const idFor = (cardId: Types.ObjectId, questionId: string) =>
  new Types.ObjectId(
    createHash("sha256").update(`${cardId.toHexString()}/${questionId}`).digest("hex").slice(0, 24),
  );

/**
 * Questions were once stored in learning cards. Moves what is left there to records of their
 * own: in the card's order, with its skill, and due since the card was made. Runs at every start
 * and does nothing once no card holds questions.
 */
export async function moveCardQuestions(): Promise<void> {
  let moved = 0;
  for await (const card of cards.withQuestions()) {
    for (const [position, { id, text, answers }] of card.questions.entries()) {
      const createdAt = new Date(card.createdAt.getTime() + position);
      await questions.insertMissing(idFor(card._id, id), {
        ownerId: card.ownerId,
        text,
        answers,
        skillId: card.skillId ?? null,
        box: 0,
        due: card.createdAt.toISOString().slice(0, 10),
        createdAt,
        updatedAt: createdAt,
      });
    }
    await cards.dropQuestions(card._id);
    moved += card.questions.length;
  }
  if (moved > 0) {
    console.log(`llmon moved ${moved} questions from cards to records of their own.`);
  }
}
