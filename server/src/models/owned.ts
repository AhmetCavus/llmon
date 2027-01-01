import type { Model } from "mongoose";
import BriefModel from "./brief.model.js";
import CardModel from "./card.model.js";
import ExperienceModel from "./experience.model.js";
import KnowledgeModel from "./knowledge.model.js";
import MaterialModel from "./material.model.js";
import MaterialPageModel from "./materialPage.model.js";
import ProfileStateModel from "./profileState.model.js";
import QuestionModel from "./question.model.js";
import ResourceModel from "./resource.model.js";
import RoleModel from "./role.model.js";
import SessionModel from "./session.model.js";
import SkillModel from "./skill.model.js";
import SkillDocModel from "./skillDoc.model.js";

type OwnedCollection = { model: Model<{ ownerId: string }> };

/**
 * Every llmon collection whose records carry `ownerId`. When a person deletes their account
 * or leaves llmon, their records are removed from each collection listed here, so a new model
 * must be added to this list (a test fails for any `Llmon*` model that is missing).
 */
export const OWNED_COLLECTIONS: readonly OwnedCollection[] = [
  ExperienceModel as unknown as OwnedCollection,
  SkillModel as unknown as OwnedCollection,
  BriefModel as unknown as OwnedCollection,
  ProfileStateModel as unknown as OwnedCollection,
  SessionModel as unknown as OwnedCollection,
  ResourceModel as unknown as OwnedCollection,
  RoleModel as unknown as OwnedCollection,
  MaterialModel as unknown as OwnedCollection,
  MaterialPageModel as unknown as OwnedCollection,
  CardModel as unknown as OwnedCollection,
  QuestionModel as unknown as OwnedCollection,
  SkillDocModel as unknown as OwnedCollection,
  KnowledgeModel as unknown as OwnedCollection,
];

/** Removes everything a person has in llmon. Safe to run again. */
export async function deleteOwnedRecords(ownerId: string): Promise<void> {
  await Promise.all(OWNED_COLLECTIONS.map(({ model }) => model.deleteMany({ ownerId })));
}
