import { groupRoles, roleCoverage, type SkillRole } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import { RoleIcon } from "./ConceptIcon";

/**
 * The learner's roles on the Roles page, grouped by how they relate to each ("Your roles",
 * "Aiming for"); an empty group is not shown. Coverage is worked out from the skills in the
 * browser, so it follows every level change at once.
 */
export function RoleList({ onAdd, onOpen }: { onAdd?: () => void; onOpen: (id: string) => void }) {
  const { copy, locale } = usePreferences();
  const { roles, skills } = useLearning();
  const text = copy.roles;
  return (
    <section className="surface" aria-labelledby="role-list">
      <div className="part">
        <h2 id="role-list">{text.title}</h2>
        <div className="actionsrow">
          {roles.length > 0 && <span className="meta">{text.count(roles.length)}</span>}
          {onAdd && (
            <button type="button" className="chip edu-small" onClick={onAdd}>
              <Icon name="plus" size={13} /> {text.add}
            </button>
          )}
        </div>
      </div>
      {roles.length === 0 ? (
        <div className="empty">
          <RoleIcon size={56} />
          <p>{text.empty}</p>
        </div>
      ) : (
        groupRoles(roles, locale).map((group) => (
          <div className="role-group" key={group.relation}>
            <h3 className="role-group-title">{text.groups[group.relation]}</h3>
            {group.roles.map((role) => (
              <RoleRow key={role.id} role={role} onOpen={() => onOpen(role.id)} skills={skills} />
            ))}
          </div>
        ))
      )}
    </section>
  );
}

function RoleRow({
  role,
  skills,
  onOpen,
}: {
  role: SkillRole;
  skills: Parameters<typeof roleCoverage>[1];
  onOpen: () => void;
}) {
  const { copy } = usePreferences();
  const text = copy.roles;
  const coverage = roleCoverage(role, skills);
  const total = coverage.must + coverage.nice;
  const share = coverage.must > 0 ? coverage.mustMet / coverage.must : 0;
  const summary =
    total === 0
      ? text.noRequirements
      : [
          coverage.must > 0 && text.mustCoverage(coverage.mustMet, coverage.must),
          coverage.nice > 0 && text.niceCoverage(coverage.niceMet, coverage.nice),
        ]
          .filter(Boolean)
          .join(" · ");
  return (
    <div className="row role-row">
      <div>
        <button type="button" className="tabletitle" onClick={onOpen}>
          <RoleIcon id={role.id} size={22} /> {role.name}
        </button>
        <small>{summary}</small>
        {coverage.must > 0 && (
          <span
            className={`coverage-bar ${coverage.mustMet === coverage.must ? "is-full" : ""}`}
            aria-hidden="true"
          >
            <i style={{ width: `${Math.round(share * 100)}%` }} />
          </span>
        )}
      </div>
      <span className="actionsrow">
        {coverage.ready && <span className="edu-tag known">{text.ready}</span>}
        <button type="button" className="chip edu-small" onClick={onOpen}>
          {text.open}
        </button>
      </span>
    </div>
  );
}
