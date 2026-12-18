import {
  filterKnowledge,
  groupKnowledge,
  KNOWLEDGE_KINDS,
  KNOWLEDGE_STATES,
  knowledgeFiltersOf,
  knowledgeQuery,
  type KnowledgeFilters,
  type KnowledgeItem,
  type KnowledgeState,
} from "@llmon/shared";
import { useEffect, useState } from "react";
import { FilterGroup } from "../../components/FilterGroup";
import { Icon } from "../../components/Icon";
import { KnowledgeDialog } from "../../components/knowledge/KnowledgeDialog";
import { KnowledgeIcon, RoleIcon, SkillIcon } from "../../components/learn/ConceptIcon";
import { goalClass } from "../../components/learn/GoalTag";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { linkHandler, navigate, profilePath, useRoute } from "../../lib/router";
import { ProfileHead } from "./ProfileHead";

/**
 * The Knowledge page: the learner's items by type, filtered by type, state, skill and role.
 * The filters combine and live in the address (`?type=&state=&skill=&role=`). `?item=<id>`
 * opens an item, an unknown id opens nothing, and `?add=knowledge` opens "Add knowledge".
 */
export function KnowledgeTab() {
  const { copy, locale } = usePreferences();
  const { loaded, knowledge, skills, roles } = useLearning();
  const route = useRoute();
  const text = copy.knowledge;
  const [open, setOpen] = useState<{ id: string | null } | null>(null);
  const filters = knowledgeFiltersOf(route.query);
  const shown = filterKnowledge(knowledge, filters, roles);
  const hasFilters = Object.values(filters).some(Boolean);
  const pathWith = (change: KnowledgeFilters) =>
    profilePath("knowledge", knowledgeQuery({ ...filters, ...change }));
  const setFilter = (change: KnowledgeFilters) => navigate(pathWith(change), { replace: true });

  const linked = route.query.get("item");
  const adding = route.query.get("add") === "knowledge";
  const plainPath = pathWith({});
  useEffect(() => {
    if (!loaded || (!linked && !adding)) {
      return;
    }
    const isKnownItem = knowledge.some((item) => item.id === linked);
    if (adding || isKnownItem) {
      setOpen({ id: adding ? null : linked });
    }
    navigate(plainPath, { replace: true });
  }, [adding, knowledge, linked, loaded, plainPath]);

  const openItem = open?.id ? knowledge.find((item) => item.id === open.id) : null;
  const isDialogShown = open !== null && (open.id === null || Boolean(openItem));

  // Filters offer only what occurs in the learner's knowledge, plus what is chosen.
  const usedKinds = KNOWLEDGE_KINDS.filter(
    (kind) => kind === filters.kind || knowledge.some((item) => item.kind === kind),
  );
  const usedSkills = skills.filter(
    (skill) =>
      skill.id === filters.skillId || knowledge.some((item) => item.skillIds.includes(skill.id)),
  );
  const usedRoles = roles.filter(
    (role) =>
      role.id === filters.roleId ||
      filterKnowledge(knowledge, { roleId: role.id }, roles).length > 0,
  );

  const addButton = (
    <button type="button" className="btn primary" onClick={() => setOpen({ id: null })}>
      <Icon name="plus" size={15} /> {text.add}
    </button>
  );

  return (
    <>
      <ProfileHead page="knowledge" actions={addButton} />
      {!loaded ? (
        <p className="surface hint">{copy.common.loading}</p>
      ) : knowledge.length === 0 ? (
        <section className="surface empty" aria-labelledby="knowledge-empty">
          <div className="concept-trio" aria-hidden="true">
            <RoleIcon size={48} />
            <SkillIcon color="amber" size={48} />
            <KnowledgeIcon state="learning" size={48} />
          </div>
          <h2 id="knowledge-empty">{text.emptyTitle}</h2>
          <p>{text.picture}</p>
          <p>{text.difference}</p>
          <p>{text.emptyText}</p>
          <div className="actionsrow">{addButton}</div>
        </section>
      ) : (
        <>
          <section className="surface material-filters" aria-label={text.filters}>
            <FilterGroup
              label={text.filter.kind}
              entries={usedKinds.map((kind) => ({ id: kind, name: text.kinds[kind] }))}
              chosen={filters.kind}
              onPick={(kind) => setFilter({ kind })}
            />
            <FilterGroup
              label={text.filter.state}
              entries={KNOWLEDGE_STATES.map((state) => ({
                id: state,
                name: text.states[state],
                icon: <KnowledgeIcon state={state} size={14} />,
              }))}
              chosen={filters.state}
              onPick={(state) => setFilter({ state })}
            />
            <FilterGroup
              label={text.filter.skill}
              entries={usedSkills.map((skill) => ({
                id: skill.id,
                name: skill.name,
                icon: <SkillIcon id={skill.id} color={skill.color} size={16} />,
              }))}
              chosen={filters.skillId}
              onPick={(skillId) => setFilter({ skillId })}
            />
            <FilterGroup
              label={text.filter.role}
              entries={usedRoles.map((role) => ({
                id: role.id,
                name: role.name,
                icon: <RoleIcon id={role.id} size={16} />,
              }))}
              chosen={filters.roleId}
              onPick={(roleId) => setFilter({ roleId })}
            />
            {hasFilters && (
              <button
                type="button"
                className="btn edu-small"
                onClick={() => navigate(profilePath("knowledge"), { replace: true })}
              >
                {text.clear}
              </button>
            )}
          </section>
          <section className="surface" aria-labelledby="knowledge-list">
            <div className="part">
              <h2 id="knowledge-list">{text.title}</h2>
              <span className="meta">{text.count(shown.length, knowledge.length)}</span>
            </div>
            {shown.length === 0 ? (
              <p className="empty">{text.noMatch}</p>
            ) : (
              groupKnowledge(shown, locale).map((group) => (
                <div className="role-group" key={group.kind}>
                  <h3 className="role-group-title">{text.groups[group.kind]}</h3>
                  {group.items.map((item) => (
                    <KnowledgeRow
                      key={item.id}
                      item={item}
                      onOpen={() => setOpen({ id: item.id })}
                    />
                  ))}
                </div>
              ))
            )}
          </section>
        </>
      )}
      {isDialogShown && (
        <KnowledgeDialog
          key={open?.id ?? "new"}
          item={openItem ?? null}
          onClose={() => setOpen(null)}
          onOpen={(id) => setOpen({ id })}
        />
      )}
    </>
  );
}

/** One item: its name and note, the skills and roles it belongs to, and its state. */
function KnowledgeRow({ item, onOpen }: { item: KnowledgeItem; onOpen: () => void }) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, skills, roles, refresh, failure } = useLearning();
  const text = copy.knowledge;
  const [busy, setBusy] = useState(false);

  async function setState(state: KnowledgeState) {
    setBusy(true);
    try {
      const { name, kind, note, skillIds, roleIds } = item;
      await session.api.updateKnowledge(item.id, { name, kind, note, skillIds, roleIds, state });
      await refresh("knowledge");
      notify(text.stateSaved(name, text.states[state]));
    } catch (failed) {
      notify(failure(failed));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="row knowledge-row">
      <KnowledgeIcon id={item.id} state={item.state} size={22} />
      <div>
        <button type="button" className="tabletitle" onClick={onOpen}>
          {item.name}
        </button>
        {item.note && <small>{item.note}</small>}
        <span className="material-links">
          {skills
            .filter((skill) => item.skillIds.includes(skill.id))
            .map((skill) => {
              const href = profilePath("skills", { skill: skill.id });
              return (
                <a
                  key={skill.id}
                  className={`goal-tag ${goalClass(skill.color)}`}
                  href={href}
                  onClick={linkHandler(href)}
                >
                  <SkillIcon id={skill.id} color={skill.color} size={14} />
                  {skill.name}
                </a>
              );
            })}
          {roles
            .filter((role) => item.roleIds.includes(role.id))
            .map((role) => {
              const href = profilePath("roles", { role: role.id });
              return (
                <a key={role.id} className="edu-tag" href={href} onClick={linkHandler(href)}>
                  <RoleIcon id={role.id} size={14} /> {role.name}
                </a>
              );
            })}
        </span>
      </div>
      <select
        className="in edu-small knowledge-state"
        aria-label={text.stateOf(item.name)}
        value={item.state}
        disabled={busy}
        onChange={(event) => void setState(event.target.value as KnowledgeState)}
      >
        {KNOWLEDGE_STATES.map((state) => (
          <option key={state} value={state}>
            {text.states[state]}
          </option>
        ))}
      </select>
    </div>
  );
}
