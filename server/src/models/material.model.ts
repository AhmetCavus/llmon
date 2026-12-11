import { createCollection, Provider } from "yappio";

/**
 * Something the learner keeps while working: in this version a note with a label, text and
 * tags (see the shared `materials.ts`). `sessionId` is the session whose Focus it was made in,
 * or null; deleting a session, skill or role only removes its id here.
 */
export type MaterialRecord = {
  ownerId: string;
  kind: string;
  label: string;
  text: string;
  tags: { name: string; key: string }[];
  sessionId: string | null;
  skillIds: string[];
  roleIds: string[];
  createdAt: Date;
  updatedAt: Date;
};

export default createCollection<MaterialRecord>("LlmonMaterial").withSchema({
  ownerId: { ...Provider.String, required: true, index: true },
  kind: { ...Provider.String, required: true },
  label: { ...Provider.String, required: true },
  text: { ...Provider.String, default: "" },
  tags: { ...Provider.Mixed, default: [] },
  sessionId: { ...Provider.String, default: null },
  skillIds: { ...Provider.Mixed, default: [] },
  roleIds: { ...Provider.Mixed, default: [] },
  createdAt: { ...Provider.Date, required: true },
  updatedAt: { ...Provider.Date, required: true },
});
