import { filterMaterials, type Material, type MaterialFilters } from "@llmon/shared";
import { useState, type ReactNode } from "react";
import { BrandMark } from "../components/BrandMark";
import { Icon } from "../components/Icon";
import { GoalDot, GoalTag } from "../components/learn/GoalTag";
import { MaterialDialog } from "../components/materials/MaterialDialog";
import { useLearning } from "../lib/learning";
import { useMaterials } from "../lib/materials";
import { dateText } from "../lib/plan";
import { usePreferences } from "../lib/preferences";
import { materialsFiltersOf, materialsPath, navigate, useRoute } from "../lib/router";

type Open = { kind: "add" } | { kind: "upload" } | { kind: "edit"; material: Material } | null;

/**
 * Materials: every note the learner keeps, newest first, filtered by skill, role and tag. The
 * filters combine and live in the address (`?skill=&role=&tag=`). Opening a material edits
 * it; notes, typed or handwritten pages, can be added here without a session.
 */
export function MaterialsPage() {
  const { copy, locale } = usePreferences();
  const { skills, roles } = useLearning();
  const { materials, tags, loaded, error, reload } = useMaterials();
  const route = useRoute();
  const [open, setOpen] = useState<Open>(null);
  const view = copy.views.materials;
  const text = copy.materials;
  const filters = materialsFiltersOf(route.query);
  const shown = filterMaterials(materials, filters);
  const hasFilters = Boolean(filters.skillId || filters.roleId || filters.tag);

  const setFilter = (change: MaterialFilters) =>
    navigate(materialsPath({ ...filters, ...change }), { replace: true });

  // Filters offer only values that occur in the learner's materials, plus the chosen ones.
  const usedSkills = skills.filter(
    (skill) =>
      skill.id === filters.skillId ||
      materials.some((material) => material.skillIds.includes(skill.id)),
  );
  const usedRoles = roles.filter(
    (role) =>
      role.id === filters.roleId ||
      materials.some((material) => material.roleIds.includes(role.id)),
  );
  const skillOf = (id: string) => skills.find((skill) => skill.id === id);
  const roleOf = (id: string) => roles.find((role) => role.id === id);

  const addButton = (primary: boolean) => (
    <button
      type="button"
      className={`btn ${primary ? "primary" : ""}`}
      onClick={() => setOpen({ kind: "add" })}
    >
      <Icon name="plus" size={15} /> {text.add}
    </button>
  );

  const uploadButton = (
    <button type="button" className="btn" onClick={() => setOpen({ kind: "upload" })}>
      <Icon name="upload" size={15} /> {text.upload}
    </button>
  );

  const filterGroup = (
    label: string,
    entries: { id: string; name: string; dot?: ReactNode }[],
    chosen: string | undefined,
    pick: (id: string | undefined) => void,
  ) =>
    entries.length > 0 && (
      <div className="material-filter" role="group" aria-label={label}>
        <span className="meta">{label}</span>
        {entries.map((entry) => (
          <button
            type="button"
            key={entry.id}
            className="chip edu-small"
            aria-pressed={chosen === entry.id}
            onClick={() => pick(chosen === entry.id ? undefined : entry.id)}
          >
            {entry.dot}
            {entry.name}
          </button>
        ))}
      </div>
    );

  return (
    <>
      <div className="work-head">
        <div>
          <h1>{view.title}</h1>
          <p>{view.lead}</p>
        </div>
        {materials.length > 0 && (
          <div className="actionsrow">
            {uploadButton}
            {addButton(true)}
          </div>
        )}
      </div>
      {error && (
        <p className="surface danger" role="alert">
          {error}
        </p>
      )}
      {!loaded ? (
        <p className="surface hint">{text.loading}</p>
      ) : materials.length === 0 ? (
        <section className="surface empty" aria-labelledby="materials-empty">
          <BrandMark size={56} />
          <h2 id="materials-empty">{view.emptyTitle}</h2>
          <p>{view.emptyText}</p>
          <div className="actionsrow">
            {addButton(true)}
            {uploadButton}
          </div>
        </section>
      ) : (
        <>
          <section className="surface material-filters" aria-label={text.filters}>
            {filterGroup(
              text.skill,
              usedSkills.map((skill) => ({
                id: skill.id,
                name: skill.name,
                dot: <GoalDot color={skill.color} />,
              })),
              filters.skillId,
              (skillId) => setFilter({ skillId }),
            )}
            {filterGroup(
              text.role,
              usedRoles.map((role) => ({ id: role.id, name: role.name })),
              filters.roleId,
              (roleId) => setFilter({ roleId }),
            )}
            {filterGroup(
              text.tag,
              tags.map((tag) => ({ id: tag.key, name: tag.name })),
              filters.tag,
              (tag) => setFilter({ tag }),
            )}
            {hasFilters && (
              <button
                type="button"
                className="btn edu-small"
                onClick={() => navigate(materialsPath(), { replace: true })}
              >
                {text.clear}
              </button>
            )}
          </section>
          <section className="surface" aria-labelledby="materials-list">
            <div className="part">
              <h2 id="materials-list">{view.title}</h2>
              <span className="meta">{text.count(shown.length, materials.length)}</span>
            </div>
            {shown.length === 0 ? (
              <p className="empty">{text.noMatch}</p>
            ) : (
              <ul className="material-list">
                {shown.map((material) => (
                  <li key={material.id}>
                    <button
                      type="button"
                      className="material-item"
                      onClick={() => setOpen({ kind: "edit", material })}
                    >
                      <span className="tiny">
                        {material.pages.length > 0
                          ? text.pages.noteWith(material.pages.length)
                          : text.kinds[material.kind]}
                      </span>
                      <strong>{material.label}</strong>
                      {material.text && <span className="material-excerpt">{material.text}</span>}
                      {material.session && (
                        <small className="meta">
                          {text.fromSession(
                            material.session.title,
                            dateText(locale, material.session.date),
                          )}
                        </small>
                      )}
                    </button>
                    <div className="material-links">
                      {material.skillIds.map((id) => {
                        const skill = skillOf(id);
                        return skill && <GoalTag key={id} name={skill.name} color={skill.color} />;
                      })}
                      {material.roleIds.map((id) => {
                        const role = roleOf(id);
                        return (
                          role && (
                            <span key={id} className="edu-tag">
                              {role.name}
                            </span>
                          )
                        );
                      })}
                      {material.tags.map((tag) => (
                        <span key={tag.key} className="tag-chip">
                          #{tag.name}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      {open && (
        <MaterialDialog
          key={open.kind === "edit" ? open.material.id : "new"}
          material={open.kind === "edit" ? open.material : null}
          upload={open.kind === "upload"}
          knownTags={tags}
          onSaved={reload}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
