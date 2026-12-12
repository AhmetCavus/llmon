import { createCollection, Provider } from "yappio";

/**
 * One documentation entry of a skill: reference text with a label (see the shared
 * `skillDocs.ts`). It belongs to its skill and is deleted with it. Kept apart from the skill,
 * because skills are read on almost every request and these texts are long.
 */
export type SkillDocRecord = {
  ownerId: string;
  skillId: string;
  label: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<SkillDocRecord>("LlmonSkillDoc").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  skillId: { ...Provider.String, required: true },
  label: { ...Provider.String, required: true },
  text: { ...Provider.String, required: true },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
