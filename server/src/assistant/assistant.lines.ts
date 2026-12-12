import {
  groupRoles,
  roleCoverage,
  type Experience,
  type Skill,
  type SkillRole,
} from "@llmon/shared";

/**
 * Text the assistant gets about the learner's roles and experience. Kept free of data access
 * so it can be tested on its own; `assistant.context.ts` reads the records.
 */

const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;

/**
 * Roles with their coverage and each requirement's state. Role names and requirements may
 * come from pasted job ads, so they are clipped and stay data.
 */
export function roleLines(list: SkillRole[], skillList: Skill[]): string {
  if (list.length === 0) {
    return "No roles yet.";
  }
  const byId = new Map(skillList.map((skill) => [skill.id, skill]));
  const relationName = { current: "holds", target: "aims for" } as const;
  return groupRoles(list, "en")
    .flatMap((group) => group.roles)
    .slice(0, 10)
    .map((role) => {
      const coverage = roleCoverage(role, skillList);
      const head = `- ${clip(role.name, 80)} (the learner ${relationName[role.relation]} this role) · must-haves ${coverage.mustMet} of ${coverage.must} covered, nice-to-haves ${coverage.niceMet} of ${coverage.nice}${coverage.ready ? " · ready" : ""}`;
      const requirements = role.requirements.slice(0, 20).map((requirement) => {
        const skill = requirement.skillId ? byId.get(requirement.skillId) : undefined;
        const linked = skill ? `linked to ${skill.name} (level ${skill.level})` : "no linked skill";
        const kind = requirement.mandatory ? "must-have" : "nice-to-have";
        return `  - ${clip(requirement.skill, 60)} · ${kind}, target ${requirement.target} · ${linked}`;
      });
      return [head, ...requirements].join("\n");
    })
    .join("\n");
}

export function experienceLines(list: Experience[]): string {
  if (list.length === 0) {
    return "No experience entries yet.";
  }
  return list
    .slice(0, 12)
    .map(
      (entry) =>
        `- ${[entry.organization, entry.role].filter(Boolean).join(" · ")}${entry.skills.length > 0 ? ` · skills: ${entry.skills.slice(0, 10).join(", ")}` : ""}`,
    )
    .join("\n");
}

const INDEX_LABELS = 40;

/** Which documentation entries some skills have, by label; "" when they have none. */
export function docIndexLines(
  list: readonly Pick<Skill, "id" | "name">[],
  labels: ReadonlyMap<string, readonly string[]>,
): string {
  let room = INDEX_LABELS;
  const lines = list.flatMap((skill) => {
    const own = labels.get(skill.id) ?? [];
    const shown = own.slice(0, room);
    room -= shown.length;
    return shown.length > 0
      ? [`- ${skill.name}: ${shown.join("; ")}${shown.length < own.length ? "; and more" : ""}`]
      : [];
  });
  return lines.join("\n");
}
