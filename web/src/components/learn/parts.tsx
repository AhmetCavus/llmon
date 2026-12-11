import type {
  BriefSummary,
  Copy,
  Experience,
  MatchState,
  Skill,
  SkillRole,
  SkillStatus,
} from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";

const STATUS_TONE: Record<SkillStatus, string> = {
  learning: "active",
  needs_review: "review",
  established: "known",
  deferred: "",
};

/** The design kit's status tag: lime for learning, amber for review, mint for established. */
export function StatusTag({ status }: { status: SkillStatus }) {
  const { copy } = usePreferences();
  return (
    <span className={`edu-tag ${STATUS_TONE[status]}`}>{copy.skillProfile.statuses[status]}</span>
  );
}

const STATE_TONE: Record<MatchState, string> = {
  direct: "known",
  transferable: "active",
  partial: "active",
  gap: "review",
  unknown: "review",
};

export function MatchTag({ state }: { state: MatchState }) {
  const { copy } = usePreferences();
  return <span className={`edu-tag ${STATE_TONE[state]}`}>{copy.review.states[state]}</span>;
}

/** Where a skill came from, newest source first, as the register's second line shows it. */
export function sourceLabel(
  copy: Copy,
  skill: Pick<Skill, "sources">,
  briefs: readonly Pick<BriefSummary, "id" | "title">[],
  roles: readonly Pick<SkillRole, "id" | "name">[] = [],
): string {
  const labels = [...skill.sources].reverse().map((source) => {
    if (source.kind === "role") {
      const role = roles.find((entry) => entry.id === source.roleId);
      return role
        ? copy.skillProfile.sources.role(role.name)
        : copy.skillProfile.sources.roleRemoved;
    }
    if (source.kind === "brief") {
      const brief = briefs.find((entry) => entry.id === source.briefId);
      return brief
        ? copy.skillProfile.sources.brief(brief.title)
        : copy.skillProfile.sources.briefRemoved;
    }
    return copy.skillProfile.sources[source.kind];
  });
  return [...new Set(labels)].join(" · ") || copy.skillProfile.sources.manual;
}

export function period(copy: Copy, entry: Pick<Experience, "start" | "end" | "ongoing">): string {
  const end = entry.ongoing ? copy.experience.present : (entry.end ?? "");
  return [entry.start ?? "", end].filter(Boolean).join(" – ");
}

export function experienceTitle(entry: Pick<Experience, "organization" | "role">): string {
  return [entry.role, entry.organization].filter(Boolean).join(" · ");
}

/** Splits a comma separated field into names. */
export const names = (value: string) =>
  value
    .split(/[,;\n]/)
    .map((name) => name.trim())
    .filter(Boolean);
