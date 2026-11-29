import { createCollection, Provider } from "yappio";

/**
 * One learning session in the learner's week. `date` and `start` are the learner's local
 * calendar date and clock time (`YYYY-MM-DD`, `HH:MM`); no time zone is stored.
 */
export type SessionRecord = {
  ownerId: string;
  skillId: string;
  title: string;
  outcome: string;
  date: string;
  start: string;
  minutes: number;
  priority: string;
  done: boolean;
  doneAt: Date | null;
  source: string;
  /** A planned session's steps, result and check; empty for sessions added by hand. */
  steps: { text: string; minutes: number }[];
  deliverable: string;
  doneWhen: string;
  /** Kept resources the session uses. */
  resourceIds: string[];
  /** What a completed session produced: a note and an https link, both possibly empty. */
  evidenceNote: string;
  evidenceLink: string;
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<SessionRecord>("LlmonSession").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  skillId: { ...Provider.String, required: true },
  title: { ...Provider.String, required: true },
  outcome: { ...Provider.String, default: "" },
  date: { ...Provider.String, required: true },
  start: { ...Provider.String, required: true },
  minutes: { ...Provider.Number, required: true },
  priority: { ...Provider.String, required: true },
  done: { ...Provider.Boolean, default: false },
  doneAt: { ...Provider.Date, default: null },
  source: { ...Provider.String, required: true },
  steps: { ...Provider.Mixed, default: [] },
  deliverable: { ...Provider.String, default: "" },
  doneWhen: { ...Provider.String, default: "" },
  resourceIds: { ...Provider.Mixed, default: [] },
  evidenceNote: { ...Provider.String, default: "" },
  evidenceLink: { ...Provider.String, default: "" },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
