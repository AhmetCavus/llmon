import { createCollection, Provider } from "yappio";

/**
 * A knowledge item: a technology, architecture, pattern, practice or guideline the learner
 * knows or wants to know (see the shared `knowledge.ts`). `key` is the normalised name;
 * together with `ownerId` it is unique (index created at startup), across all types. Links to
 * skills and roles are kept here; deleting a skill or role only removes its id.
 */
export type KnowledgeRecord = {
  ownerId: string;
  name: string;
  key: string;
  kind: string;
  state: string;
  note: string;
  skillIds: string[];
  roleIds: string[];
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<KnowledgeRecord>("LlmonKnowledge").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  name: { ...Provider.String, required: true },
  key: { ...Provider.String, required: true },
  kind: { ...Provider.String, required: true },
  state: { ...Provider.String, default: "to_learn" },
  note: { ...Provider.String, default: "" },
  skillIds: { ...Provider.Mixed, default: [] },
  roleIds: { ...Provider.Mixed, default: [] },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
