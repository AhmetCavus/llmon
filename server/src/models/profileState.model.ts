import { createCollection, Provider } from "yappio";

/**
 * When the learner's experience or skills last changed by their own hand or an import.
 * Brief matching records this value, so the review can say when results may be outdated.
 * Decisions on a brief do not count as a change.
 */
export type ProfileStateRecord = {
  ownerId: string;
  changedAt: Date;
};

export default createCollection<ProfileStateRecord>("LlmonProfileState").withSchema({
  ownerId: { ...Provider.String, required: true, unique: true },
  changedAt: { ...Provider.Date, required: true },
});
