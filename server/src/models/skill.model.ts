import { createCollection, Provider } from "yappio";

/**
 * One skill of the learner. `key` is the normalised name; together with `ownerId` it is
 * unique (index created at startup), so a learner has each skill once.
 */
export type SkillRecord = {
  ownerId: string;
  name: string;
  key: string;
  aliases: string[];
  level: string;
  target: string;
  status: string;
  outcome: string;
  evidenceNote: string;
  experienceIds: string[];
  /** The strategic goal: kind, certifications, description, target date; null when none. */
  strategy: {
    kind: string;
    /** Names, or absent, in goals stored earlier; see `storedStrategy`. */
    certifications: { name: string; url: string }[];
    description: string;
    targetDate: string;
  } | null;
  /** One of SKILL_COLORS; empty for skills stored before colours existed. */
  color: string;
  /** Steps toward the target the learner can tick; empty for skills stored before them. */
  milestones: { id: string; text: string; done: boolean; doneAt: string | null }[];
  sources: { kind: string; briefId?: string; requirementId?: string; roleId?: string }[];
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<SkillRecord>("LlmonSkill").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  name: { ...Provider.String, required: true },
  key: { ...Provider.String, required: true },
  aliases: { ...Provider.Mixed, default: [] },
  level: { ...Provider.String, required: true },
  target: { ...Provider.String, required: true },
  status: { ...Provider.String, required: true },
  outcome: { ...Provider.String, default: "" },
  evidenceNote: { ...Provider.String, default: "" },
  experienceIds: { ...Provider.Mixed, default: [] },
  strategy: { ...Provider.Mixed, default: null },
  color: { ...Provider.String, default: "" },
  milestones: { ...Provider.Mixed, default: [] },
  sources: { ...Provider.Mixed, default: [] },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
