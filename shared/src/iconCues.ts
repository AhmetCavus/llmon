import type { KnowledgeItem } from "./knowledge.js";
import { roleCoverage, type SkillRole } from "./roles.js";
import type { Skill } from "./skills.js";

/**
 * When the icons of roles, skills and knowledge move: two snapshots of the learner's records,
 * before and after a change, give at most one cue per record. Comparing snapshots covers every
 * way a change can happen, such as a skill's new level making a role ready.
 */

export type IconCue =
  | { kind: "finished" }
  /** A part joined this skill or role: an item's drop or a skill's wedge. */
  | { kind: "merged"; part: "skill" | "knowledge" };

export type IconSnapshot = {
  skills: readonly Pick<Skill, "id" | "status" | "level">[];
  roles: readonly Pick<SkillRole, "id" | "relation" | "requirements">[];
  knowledge: readonly Pick<KnowledgeItem, "id" | "state" | "skillIds" | "roleIds">[];
};

const byId = <T extends { id: string }>(list: readonly T[]) =>
  new Map(list.map((entry) => [entry.id, entry]));

const linkedSkills = (role: IconSnapshot["roles"][number] | undefined) =>
  new Set((role?.requirements ?? []).flatMap((requirement) => requirement.skillId ?? []));

/**
 * The cues of a change, by record id; `finished` wins over `merged`. Only a record that
 * existed before can finish, so nothing plays for one that is added as already finished.
 */
export function iconCues(before: IconSnapshot, after: IconSnapshot): Map<string, IconCue> {
  const cues = new Map<string, IconCue>();
  const present = new Set([...after.skills, ...after.roles].map((entry) => entry.id));
  const merge = (id: string, part: "skill" | "knowledge") => {
    if (present.has(id)) {
      cues.set(id, { kind: "merged", part });
    }
  };

  const itemsBefore = byId(before.knowledge);
  for (const item of after.knowledge) {
    const previous = itemsBefore.get(item.id);
    const had = new Set([...(previous?.skillIds ?? []), ...(previous?.roleIds ?? [])]);
    [...item.skillIds, ...item.roleIds]
      .filter((id) => !had.has(id))
      .forEach((id) => merge(id, "knowledge"));
  }
  const rolesBefore = byId(before.roles);
  for (const role of after.roles) {
    const had = linkedSkills(rolesBefore.get(role.id));
    if ([...linkedSkills(role)].some((id) => !had.has(id))) {
      merge(role.id, "skill");
    }
  }

  const finish = (id: string) => cues.set(id, { kind: "finished" });
  for (const item of after.knowledge) {
    const previous = itemsBefore.get(item.id);
    if (previous && previous.state !== "applied" && item.state === "applied") {
      finish(item.id);
    }
  }
  const skillsBefore = byId(before.skills);
  for (const skill of after.skills) {
    const previous = skillsBefore.get(skill.id);
    if (previous && previous.status !== "established" && skill.status === "established") {
      finish(skill.id);
    }
  }
  for (const role of after.roles) {
    const previous = rolesBefore.get(role.id);
    const isNewlyReady =
      previous &&
      !roleCoverage(previous, before.skills).ready &&
      roleCoverage(role, after.skills).ready;
    if (isNewlyReady) {
      finish(role.id);
    }
  }
  return cues;
}
