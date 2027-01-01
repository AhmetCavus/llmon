import { cardSchema, type Answer, type Card, type Schedule } from "@llmon/shared";
import type { Types } from "mongoose";
import CardModel, { type CardRecord } from "../models/card.model.js";
import { ownedRecord } from "../platform/owned.js";

type Stored = CardRecord & { _id: unknown };
export type CardFields = Omit<CardRecord, "ownerId" | "createdAt" | "updatedAt">;

function toCard(record: Stored): Card {
  return cardSchema.parse({
    id: String(record._id),
    term: record.term,
    description: record.description,
    sessionId: record.sessionId ?? null,
    skillId: record.skillId ?? null,
    experienceId: record.experienceId ?? null,
    color: record.color ?? null,
    scene: record.scene ?? null,
    box: record.box ?? 0,
    due: record.due,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });
}

/** Cards are listed newest first. */
export async function ensureIndexes(): Promise<void> {
  await CardModel.model.collection.createIndex(
    { ownerId: 1, createdAt: -1 },
    { name: "owner_card_created" },
  );
}

/** The learner's cards, newest first. */
export async function list(ownerId: string): Promise<Card[]> {
  const records = await CardModel.model
    .find({ ownerId })
    .sort({ createdAt: -1, _id: -1 })
    .lean<Stored[]>();
  return records.map(toCard);
}

export async function count(ownerId: string): Promise<number> {
  return CardModel.model.countDocuments({ ownerId });
}

export async function find(ownerId: string, id: string): Promise<Card | null> {
  const record = await CardModel.model.findOne(ownedRecord(ownerId, id)).lean<Stored | null>();
  return record ? toCard(record) : null;
}

/** Stores the cards in their order; the last one is the newest. */
export async function createMany(ownerId: string, cards: readonly CardFields[]): Promise<Card[]> {
  const now = new Date();
  const created = await CardModel.model.insertMany(
    cards.map((card) => ({ ...card, ownerId, createdAt: now, updatedAt: now })),
  );
  return created.map((record) => toCard(record.toObject() as Stored));
}

export async function update(
  ownerId: string,
  id: string,
  fields: Partial<CardFields>,
): Promise<Card | null> {
  const record = await CardModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { ...fields, updatedAt: new Date() },
      { new: true, runValidators: true },
    )
    .lean<Stored | null>();
  return record ? toCard(record) : null;
}

/** Stores when a card is due and nothing else, so an answer cannot undo an edit made meanwhile. */
export const review = (ownerId: string, id: string, { box, due }: Schedule): Promise<Card | null> =>
  update(ownerId, id, { box, due });

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await CardModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
}

/** Links cards without a session to the one that records their free focus. */
export async function linkSession(
  ownerId: string,
  ids: readonly string[],
  sessionId: string,
): Promise<void> {
  await CardModel.model.updateMany(
    { ownerId, _id: { $in: [...ids] }, sessionId: null },
    { $set: { sessionId } },
  );
}

/** The cards of deleted sessions stay, without the link. */
export async function unlinkSessions(
  ownerId: string,
  sessionIds: readonly string[],
): Promise<void> {
  if (sessionIds.length === 0) {
    return;
  }
  await CardModel.model.updateMany(
    { ownerId, sessionId: { $in: [...sessionIds] } },
    { $set: { sessionId: null } },
  );
}

/** The cards of a deleted skill stay, without the link. */
export async function unlinkSkill(ownerId: string, skillId: string): Promise<void> {
  await CardModel.model.updateMany({ ownerId, skillId }, { $set: { skillId: null } });
}

/** The cards of a deleted experience entry stay, without the link. */
export async function unlinkExperience(ownerId: string, experienceId: string): Promise<void> {
  await CardModel.model.updateMany({ ownerId, experienceId }, { $set: { experienceId: null } });
}

/** A question as cards held it before questions became records of their own. */
export type CardQuestion = { id: string; text: string; answers: Answer[] };
type CardWithQuestions = Pick<CardRecord, "ownerId" | "skillId" | "createdAt"> & {
  _id: Types.ObjectId;
  questions: CardQuestion[];
};

/** Every learner's cards that still hold questions. The model no longer knows the field. */
export const withQuestions = () =>
  CardModel.model.collection.find<CardWithQuestions>({ "questions.0": { $exists: true } });

export async function dropQuestions(id: Types.ObjectId): Promise<void> {
  await CardModel.model.collection.updateOne({ _id: id }, { $unset: { questions: "" } });
}
