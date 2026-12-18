import type { KnowledgeState, SkillColor } from "@llmon/shared";
import { useId, type ReactNode } from "react";
import { useConceptMotion } from "../../lib/conceptMotion";
import { goalClass } from "./GoalTag";

/**
 * The icons of the three concepts: a role is a cut lemon, a skill a wedge of it and knowledge
 * a vitamin drop. All are decorative, next to the name they belong to. With `id` they follow
 * that record: they keep a selected look while it is open and play its cues
 * (`lib/conceptMotion.ts`); from 32 px they also move once when they appear.
 */

const DROP = "M12 2.8C12 2.8 5.4 10 5.4 14.7a6.6 6.6 0 0 0 13.2 0C18.6 10 12 2.8 12 2.8Z";
const WEDGE = "M2 8.5h20a10 10 0 0 1-20 0Z";
const SEGMENTS = [0, 1, 2, 3, 4, 5, 6, 7];

type IconProps = { id?: string; size?: number };

function Concept({
  id,
  size = 18,
  className,
  children,
}: IconProps & { className: string; children: ReactNode }) {
  const { isSelected, playing, part } = useConceptMotion(id, size);
  const classes = [
    "concept",
    className,
    isSelected && "is-selected",
    playing && `plays-${playing}`,
    playing === "merged" && `joins-${part}`,
  ];
  return (
    <svg
      className={classes.filter(Boolean).join(" ")}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** The part that joins a skill or role; hidden except while the merged movement plays. */
const JoiningDrop = () => (
  <g className="concept-joining is-knowledge">
    <path d={DROP} transform="translate(7 7) scale(.42)" />
  </g>
);

/** A role: a cut lemon. Its eight segments say nothing about the number of requirements. */
export function RoleIcon({ id, size }: IconProps) {
  return (
    <Concept id={id} size={size} className="concept-role">
      <g className="concept-body">
        <circle className="concept-rind" cx="12" cy="12" r="10.4" />
        {SEGMENTS.map((segment) => (
          <g key={segment} transform={`rotate(${segment * 45} 12 12)`}>
            <path className="concept-segment" d="M12 10.5 9.6 5.3Q12 3.9 14.4 5.3Z" />
            <path
              className="concept-segment-light"
              style={{ animationDelay: `${segment * 45}ms` }}
              d="M12 10.5 9.6 5.3Q12 3.9 14.4 5.3Z"
            />
          </g>
        ))}
      </g>
      <g className="concept-joining is-skill">
        <path d={WEDGE} transform="translate(6 5) scale(.5)" />
      </g>
      <JoiningDrop />
    </Concept>
  );
}

/** A skill: one wedge in the skill's own colour. */
export function SkillIcon({ id, size, color }: IconProps & { color: SkillColor | undefined }) {
  const clip = useId();
  return (
    <Concept id={id} size={size} className={`concept-skill ${goalClass(color)}`}>
      <clipPath id={clip}>
        <path d={WEDGE} />
      </clipPath>
      <g className="concept-body">
        <path className="concept-rind" d={WEDGE} />
        <path className="concept-pulp" d="M5 10.1h14a7.2 7.2 0 0 1-14 0Z" />
        <path className="concept-lines" d="m12 10.1-4 5m4-5v6m0-6 4 5" />
        <g clipPath={`url(#${clip})`}>
          <path className="concept-shine" d="M-5 22 1 4h4l-6 18Z" />
        </g>
      </g>
      <JoiningDrop />
    </Concept>
  );
}

/** Knowledge: a drop that is empty, half full or full. */
export function KnowledgeIcon({ id, size, state }: IconProps & { state: KnowledgeState }) {
  const clip = useId();
  return (
    <Concept id={id} size={size} className={`concept-knowledge is-${state}`}>
      <clipPath id={clip}>
        <path d={DROP} />
      </clipPath>
      <g className="concept-body">
        <g clipPath={`url(#${clip})`}>
          <rect className="concept-fill" x="4" y="2" width="16" height="20" />
        </g>
        <path className="concept-outline" d={DROP} />
      </g>
      <path className="concept-spark" d="M20.5 2v4m-2-2h4M3.5 5v3M2 6.5h3" />
    </Concept>
  );
}
