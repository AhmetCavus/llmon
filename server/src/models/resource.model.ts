import { createCollection, Provider } from "yappio";

/**
 * A learning resource or certificate the learner kept from a plan's suggestions. llmon keeps
 * the link as text and never fetches it.
 */
export type ResourceRecord = {
  ownerId: string;
  skillId: string;
  kind: string;
  title: string;
  provider: string;
  url: string;
  why: string;
  source: "model";
  createdAt: Date;
};

export default createCollection<ResourceRecord>("LlmonResource").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  skillId: { ...Provider.String, required: true },
  kind: { ...Provider.String, required: true },
  title: { ...Provider.String, required: true },
  provider: { ...Provider.String, required: true },
  url: { ...Provider.String, required: true },
  why: { ...Provider.String, default: "" },
  source: { ...Provider.String, required: true },
  createdAt: { ...Provider.Date, required: true },
});
