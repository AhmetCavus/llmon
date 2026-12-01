import { createRequire } from "node:module";
import type { AdminOverview } from "@llmon/shared";
import { OWNED_COLLECTIONS } from "../models/owned.js";
import { cachedAvailability, inference } from "../platform/inference/provider.js";

const WEEK = 7 * 24 * 60 * 60 * 1000;
const version = (createRequire(import.meta.url)("../../package.json") as { version: string })
  .version;

type OwnerSpan = {
  _id: string;
  first: { getTimestamp(): Date };
  last: { getTimestamp(): Date };
};

/**
 * Totals only: the panel never shows a learner's skills, plans, sessions or evidence.
 * Accounts live in yappio-auth, so llmon counts the people who have records here: as new
 * those whose first record is from the last seven days, as active those who created one then.
 */
export async function overview(now = new Date()): Promise<AdminOverview> {
  const spans = await Promise.all(
    OWNED_COLLECTIONS.map(({ model }) =>
      model.aggregate<OwnerSpan>([
        { $group: { _id: "$ownerId", first: { $min: "$_id" }, last: { $max: "$_id" } } },
      ]),
    ),
  );
  const firstSeen = new Map<string, number>();
  const lastSeen = new Map<string, number>();
  for (const { _id: owner, first, last } of spans.flat()) {
    const from = first.getTimestamp().getTime();
    const to = last.getTimestamp().getTime();
    firstSeen.set(owner, Math.min(from, firstSeen.get(owner) ?? from));
    lastSeen.set(owner, Math.max(to, lastSeen.get(owner) ?? to));
  }
  const weekAgo = now.getTime() - WEEK;
  return {
    users: firstSeen.size,
    newUsersThisWeek: [...firstSeen.values()].filter((at) => at >= weekAgo).length,
    activeUsersThisWeek: [...lastSeen.values()].filter((at) => at >= weekAgo).length,
    system: {
      version,
      model: { id: inference().modelId, available: await cachedAvailability() },
    },
  };
}
