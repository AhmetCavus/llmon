import type { Model } from "mongoose";
import AccountSecurityModel from "./accountSecurity.model.js";

type OwnedCollection = { model: Model<{ ownerId: string }> };

/**
 * Every llmon collection whose records carry `ownerId`. Deleting an account removes the
 * records of each collection listed here, so a new model must be added to this list
 * (a test fails for any `Llmon*` model that is missing).
 */
export const OWNED_COLLECTIONS: readonly OwnedCollection[] = [
  AccountSecurityModel as unknown as OwnedCollection,
];
