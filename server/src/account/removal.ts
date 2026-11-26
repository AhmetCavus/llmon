import { OWNED_COLLECTIONS } from "../models/owned.js";
import { ApiTokens, Profiles } from "../platform/yappio.js";

/** Removes an account together with every record it owns and its issued API tokens. */
export async function removeAccount(id: string): Promise<void> {
  const owned = { ownerId: id };
  await Promise.all([
    ...OWNED_COLLECTIONS.map((collection) => collection.model.deleteMany(owned)),
    ApiTokens.model.deleteMany({ uid: id }),
  ]);
  await Profiles.model.deleteOne({ _id: id });
}
