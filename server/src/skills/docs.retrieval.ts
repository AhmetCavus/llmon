import {
  limitPassages,
  passagesOf,
  searchDocs,
  type DocPassage,
  type DocQuery,
  type PassageLimits,
  type Skill,
  type SkillDoc,
} from "@llmon/shared";
import * as docs from "./docs.repository.js";

/**
 * Finding passages in a learner's documentation: the only way the assistant and plans search
 * it. How passages are ranked is a replaceable part. Today that is the word search; a ranking
 * by embeddings can be added beside it, with vectors kept under each passage's `key`, without
 * changing the callers or the stored entries.
 */

/** Ranks passages for a query, best first, leaving out those that do not fit. */
export type PassageRanker = (
  passages: readonly DocPassage[],
  query: DocQuery,
) => Promise<readonly DocPassage[]>;

export const wordSearch: PassageRanker = async (passages, query) => searchDocs(passages, query);

export type PassageRequest = DocQuery & { limits: PassageLimits };
type DocSkill = Pick<Skill, "id" | "name" | "aliases">;

/** Splits, ranks and limits; entries of a skill that is not given are left out. */
export async function rankPassages(
  entries: readonly SkillDoc[],
  skills: readonly DocSkill[],
  { limits, ...query }: PassageRequest,
  rank: PassageRanker = wordSearch,
): Promise<DocPassage[]> {
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const passages = entries.flatMap((entry) => {
    const skill = byId.get(entry.skillId);
    return skill ? passagesOf(entry, [skill.name, ...skill.aliases]) : [];
  });
  return passages.length > 0 ? limitPassages(await rank(passages, query), limits) : [];
}

/** The passages of the learner's documentation that fit a question, best first. */
export async function findPassages(
  ownerId: string,
  skills: readonly DocSkill[],
  request: PassageRequest,
): Promise<DocPassage[]> {
  return rankPassages(await docs.list(ownerId, request.within), skills, request);
}

/** The labels of the learner's documentation by skill id, in the order they were added. */
export async function docLabels(ownerId: string): Promise<Map<string, string[]>> {
  const labels = new Map<string, string[]>();
  for (const entry of await docs.labels(ownerId)) {
    labels.set(entry.skillId, [...(labels.get(entry.skillId) ?? []), entry.label]);
  }
  return labels;
}
