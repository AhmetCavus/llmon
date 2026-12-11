import { createCollection, Provider } from "yappio";

/**
 * A role the learner holds or aims for, with its skill requirements stored inline (see the
 * shared `roles.ts`). `key` is the normalised name; together with `ownerId` it is unique
 * (index created at startup), so a learner has each role once.
 */
export type RoleRecord = {
  ownerId: string;
  name: string;
  key: string;
  relation: string;
  description: string;
  requirements: unknown[];
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<RoleRecord>("LlmonRole").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  name: { ...Provider.String, required: true },
  key: { ...Provider.String, required: true },
  relation: { ...Provider.String, default: "current" },
  description: { ...Provider.String, default: "" },
  requirements: { ...Provider.Mixed, default: [] },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
