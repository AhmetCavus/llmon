import type { Answer } from "@llmon/shared";
import { createCollection, Provider } from "yappio";

/** A question with its answers (see the shared `questions.ts`). Deleting a skill only removes its id. */
export type QuestionRecord = {
  ownerId: string;
  text: string;
  answers: Answer[];
  skillId: string | null;
  /** How often in a row it was known when due, and the local date it is due again. */
  box: number;
  due: string;
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<QuestionRecord>("LlmonQuestion").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  text: { ...Provider.String, required: true },
  answers: { ...Provider.Mixed, required: true },
  skillId: { ...Provider.String, default: null },
  box: { ...Provider.Number, default: 0 },
  due: { ...Provider.String, required: true },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
