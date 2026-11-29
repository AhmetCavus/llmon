import ProfileStateModel, { type ProfileStateRecord } from "../models/profileState.model.js";

/** Records that the learner's experience or skills changed (not through a brief decision). */
export async function touchProfile(ownerId: string, at = new Date()): Promise<void> {
  await ProfileStateModel.model.updateOne(
    { ownerId },
    { $set: { changedAt: at }, $setOnInsert: { ownerId } },
    { upsert: true },
  );
}

/** When the profile last changed, as an ISO timestamp; null if it never did. */
export async function profileChangedAt(ownerId: string): Promise<string | null> {
  const record = await ProfileStateModel.model
    .findOne({ ownerId })
    .lean<ProfileStateRecord | null>();
  return record ? record.changedAt.toISOString() : null;
}
