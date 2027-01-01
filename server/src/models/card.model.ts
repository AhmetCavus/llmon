import type { CardQuestion, CardScene, SkillColor } from "@llmon/shared";
import { createCollection, Provider } from "yappio";

/**
 * A learning card (see the shared `cards.ts`). `sessionId` is the session whose Focus it was
 * made in; deleting a session, skill or experience entry only removes its id here.
 */
export type CardRecord = {
  ownerId: string;
  term: string;
  description: string;
  sessionId: string | null;
  skillId: string | null;
  experienceId: string | null;
  /** Chosen by the learner; null, or missing on cards from before colours, follows the skill. */
  color: SkillColor | null;
  /** The memory line; missing on cards from before it. */
  scene: CardScene | null;
  /** Asked by the quiz; missing on cards from before questions. */
  questions: CardQuestion[];
  /** How often in a row the card (all of its questions) was known when due, and the local date it is due again. */
  box: number;
  due: string;
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<CardRecord>("LlmonCard").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  term: { ...Provider.String, required: true },
  description: { ...Provider.String, required: true },
  sessionId: { ...Provider.String, default: null },
  skillId: { ...Provider.String, default: null },
  experienceId: { ...Provider.String, default: null },
  color: { ...Provider.String, default: null },
  scene: { type: Object, default: null },
  questions: { ...Provider.Mixed, default: [] },
  box: { ...Provider.Number, default: 0 },
  due: { ...Provider.String, required: true },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
