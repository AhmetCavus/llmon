import type { SkillColor } from "@llmon/shared";

/** The class that gives an element its learning goal's colour (`--goal`, `--goal-soft`). */
export const goalClass = (color: SkillColor | undefined) => `goal-${color ?? "lime"}`;

/** A small dot in the goal's colour, for lists and the rail. */
export function GoalDot({ color }: { color: SkillColor | undefined }) {
  return <span className={`goal-dot ${goalClass(color)}`} aria-hidden="true" />;
}

/**
 * llmon's lime mark in the goal's colour, for the landing page: the lime stays as it is, other
 * colours tint it. In the workspace a skill is a wedge (`SkillIcon`).
 */
export function GoalMark({ color, size = 18 }: { color: SkillColor | undefined; size?: number }) {
  return (
    <span
      className={`goal-mark ${goalClass(color)}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <img src="/brand/lime.png" width={size} height={size} alt="" />
    </span>
  );
}

/** The goal's name as a tag in its colour. */
export function GoalTag({ name, color }: { name: string; color: SkillColor | undefined }) {
  return <span className={`goal-tag ${goalClass(color)}`}>{name}</span>;
}
