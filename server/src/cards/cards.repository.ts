import { cardSchema, type Card, type CardQuestion } from "@llmon/shared";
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
    questions: record.questions ?? [],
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

/**
 * Stores a quiz answer: the schedule and the states of `questions`, nothing else, so an answer
 * cannot undo an edit made at the same time.
 */
export async function review(
  ownerId: string,
  id: string,
  schedule: Pick<Card, "box" | "due">,
  questions: readonly Pick<CardQuestion, "id" | "state">[],
): Promise<Card | null> {
  const states = questions.map(({ state }, index) => [`questions.$[q${index}].state`, state]);
  const record = await CardModel.model
    .findOneAndUpdate(
      ownedRecord(ownerId, id),
      { $set: { ...schedule, ...Object.fromEntries(states), updatedAt: new Date() } },
      {
        new: true,
        arrayFilters: questions.map((question, index) => ({ [`q${index}.id`]: question.id })),
      },
    )
    .lean<Stored | null>();
  return record ? toCard(record) : null;
}

export async function remove(ownerId: string, id: string): Promise<boolean> {
  const result = await CardModel.model.deleteOne(ownedRecord(ownerId, id));
  return result.deletedCount > 0;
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
