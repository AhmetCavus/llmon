import type {
  BriefSummary,
  Copy,
  Experience,
  MatchState,
  Skill,
  SkillRole,
  SkillStatus,
} from "@llmon/shared";
import { Fragment } from "react";
import { usePreferences } from "../../lib/preferences";
import { linkHandler, profilePath, projectPath } from "../../lib/router";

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
  return sourceEntries(copy, skill, briefs, roles)
    .map((entry) => entry.label)
    .join(" · ");
}

type SourceEntry = { label: string; href: string | null };

/** A skill's sources with where each leads, newest first and without repeated labels. */
function sourceEntries(
  copy: Copy,
  skill: Pick<Skill, "sources">,
  briefs: readonly Pick<BriefSummary, "id" | "title">[],
  roles: readonly Pick<SkillRole, "id" | "name">[],
): SourceEntry[] {
  const text = copy.skillProfile.sources;
  const entries = [...skill.sources].reverse().map((source): SourceEntry => {
    if (source.kind === "role") {
      const role = roles.find((entry) => entry.id === source.roleId);
      const href = source.roleId ? profilePath("roles", { role: source.roleId }) : null;
      return { label: role ? text.role(role.name) : text.roleRemoved, href };
    }
    if (source.kind === "brief") {
      const brief = briefs.find((entry) => entry.id === source.briefId);
      return brief
        ? { label: text.brief(brief.title), href: projectPath(brief.id) }
        : { label: text.briefRemoved, href: null };
    }
    const href = source.kind === "cv" ? profilePath("experience") : null;
    return { label: text[source.kind], href };
  });
  const seen = new Set<string>();
  const unique = entries.filter((entry) => !seen.has(entry.label) && seen.add(entry.label));
  return unique.length > 0 ? unique : [{ label: text.manual, href: null }];
}

/**
 * A skill's sources as links: a project opens its review, a role opens on the Roles page
 * and a CV import opens the Experience page.
 */
export function SourceLinks({
  skill,
  briefs,
  roles,
}: {
  skill: Pick<Skill, "sources">;
  briefs: readonly Pick<BriefSummary, "id" | "title">[];
  roles: readonly Pick<SkillRole, "id" | "name">[];
}) {
  const { copy } = usePreferences();
  return (
    <>
      {sourceEntries(copy, skill, briefs, roles).map((entry, index) => (
        <Fragment key={entry.label}>
          {index > 0 && " · "}
          {entry.href ? (
            <a className="source-link" href={entry.href} onClick={linkHandler(entry.href)}>
              {entry.label}
            </a>
          ) : (
            entry.label
          )}
        </Fragment>
      ))}
    </>
  );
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
