import type { Types } from "mongoose";
import { createCollection, Provider } from "yappio";

/** A position or project of the learner, cited as evidence in skill review. */
export type ExperienceRecord = {
  ownerId: string;
  organization: string;
  role: string;
  /** "YYYY-MM", or null when not known. */
  start: string | null;
  /** "YYYY-MM", or null while ongoing or not known. */
  end: string | null;
  ongoing: boolean;
  description: string;
  /** Keep the learner's wording even when the skill is unknown or later removed. */
  skills: { name: string; key: string; ref?: Types.ObjectId }[];
  source: "cv" | "manual";
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<ExperienceRecord>("LlmonExperience").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  organization: { ...Provider.String, default: "" },
  role: { ...Provider.String, default: "" },
  start: { ...Provider.String, default: null },
  end: { ...Provider.String, default: null },
  ongoing: { ...Provider.Boolean, default: false },
  description: { ...Provider.String, default: "" },
  skills: {
    ...Provider.Array.of({
      ref: { ...Provider.ObjectId, ref: "LlmonSkill", required: false },
      key: { ...Provider.String, required: true },
      name: { ...Provider.String, required: true },
    }),
    default: [],
  },
  source: { ...Provider.String, required: true },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
