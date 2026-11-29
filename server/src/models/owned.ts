import type { Model } from "mongoose";
import AccountSecurityModel from "./accountSecurity.model.js";
import BriefModel from "./brief.model.js";
import ExperienceModel from "./experience.model.js";
import ProfileStateModel from "./profileState.model.js";
import ResourceModel from "./resource.model.js";
import SessionModel from "./session.model.js";
import SkillModel from "./skill.model.js";

type OwnedCollection = { model: Model<{ ownerId: string }> };

/**
 * Every llmon collection whose records carry `ownerId`. Deleting an account removes the
 * records of each collection listed here, so a new model must be added to this list
 * (a test fails for any `Llmon*` model that is missing).
 */
export const OWNED_COLLECTIONS: readonly OwnedCollection[] = [
  AccountSecurityModel as unknown as OwnedCollection,
  ExperienceModel as unknown as OwnedCollection,
  SkillModel as unknown as OwnedCollection,
  BriefModel as unknown as OwnedCollection,
  ProfileStateModel as unknown as OwnedCollection,
  SessionModel as unknown as OwnedCollection,
  ResourceModel as unknown as OwnedCollection,
];
