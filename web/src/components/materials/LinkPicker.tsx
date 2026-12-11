import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { GoalDot } from "../learn/GoalTag";

/**
 * Chooses skills and roles for materials: one toggle chip per skill (with its goal colour) and
 * per role of the learner.
 */
export function LinkPicker({
  skillIds,
  roleIds,
  onSkills,
  onRoles,
}: {
  skillIds: readonly string[];
  roleIds: readonly string[];
  onSkills: (ids: string[]) => void;
  onRoles: (ids: string[]) => void;
}) {
  const { copy, locale } = usePreferences();
  const { skills, roles } = useLearning();
  const text = copy.materials.fields;
  const toggle = (ids: readonly string[], id: string) =>
    ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id];
  const byName = <T extends { name: string }>(list: readonly T[]) =>
    [...list].sort((a, b) => a.name.localeCompare(b.name, locale, { sensitivity: "base" }));
  return (
    <div className="link-picker">
      <fieldset>
        <legend>{text.skills}</legend>
        {skills.length === 0 ? (
          <p className="meta">{text.noSkills}</p>
        ) : (
          <div className="chip-row">
            {byName(skills).map((skill) => (
              <button
                type="button"
                key={skill.id}
                className="chip edu-small"
                aria-pressed={skillIds.includes(skill.id)}
                onClick={() => onSkills(toggle(skillIds, skill.id))}
              >
                <GoalDot color={skill.color} />
                {skill.name}
              </button>
            ))}
          </div>
        )}
      </fieldset>
      <fieldset>
        <legend>{text.roles}</legend>
        {roles.length === 0 ? (
          <p className="meta">{text.noRoles}</p>
        ) : (
          <div className="chip-row">
            {byName(roles).map((role) => (
              <button
                type="button"
                key={role.id}
                className="chip edu-small"
                aria-pressed={roleIds.includes(role.id)}
                onClick={() => onRoles(toggle(roleIds, role.id))}
              >
                {role.name}
              </button>
            ))}
          </div>
        )}
      </fieldset>
    </div>
  );
}
