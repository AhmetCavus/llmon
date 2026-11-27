import { createCollection, Provider } from "yappio";

/**
 * A project brief with its extracted requirements, the last matching results and the
 * learner's decisions, keyed by stable requirement id (see the shared `briefs.ts`).
 */
export type BriefRecord = {
  ownerId: string;
  title: string;
  url: string;
  description: string;
  extraction: unknown;
  matching: unknown;
  decisions: unknown;
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<BriefRecord>("LlmonBrief").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  title: { ...Provider.String, required: true },
  url: { ...Provider.String, default: "" },
  description: { ...Provider.String, required: true },
  extraction: { ...Provider.Mixed, default: null },
  matching: { ...Provider.Mixed, default: null },
  decisions: { ...Provider.Mixed, default: {} },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
