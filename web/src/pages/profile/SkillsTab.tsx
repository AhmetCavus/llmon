import { useEffect, useState } from "react";
import { filterSkills, skillStatusCounts, type SkillFilter } from "@llmon/shared";
import { BrandMark } from "../../components/BrandMark";
import { Icon } from "../../components/Icon";
import { BriefDialog } from "../../components/learn/BriefDialog";
import { CvImportDialog } from "../../components/learn/CvImportDialog";
import { ExperienceDialog } from "../../components/learn/ExperienceDialog";
import { SourceLinks, StatusTag } from "../../components/learn/parts";
import { SkillIcon } from "../../components/learn/ConceptIcon";
import { SkillDialog } from "../../components/learn/SkillDialog";
import { SkillSelectionBar } from "../../components/learn/SkillSelectionBar";
import { useAssistantPage } from "../../lib/assistant";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { navigate, profilePath, useRoute } from "../../lib/router";
import { strategyTag } from "../../lib/plan";
import { ProfileHead } from "./ProfileHead";

type Open =
  | { kind: "skill"; id: string | null }
  | { kind: "experience"; id: string | null }
  | { kind: "import" }
  | { kind: "brief" }
  | null;

const FILTERS: SkillFilter[] = ["all", "learning", "needs_review", "established", "deferred"];

/**
 * The Profile's Skills page from the design kit: filters, the skill register and the review
 * line. `?skill=<id>` opens a skill's dialog, so the Dashboard and the rail's goals lead
 * straight to a skill; `?add=skill` opens "Add skill". Checkboxes select shown skills to set
 * their learning status or remove them together. While the learner has no data at all, it
 * shows the first steps: import a CV, add a project or a skill.
 */
export function SkillsTab() {
  const { copy, locale } = usePreferences();
  const { session, loaded, skills, experience, briefs, roles, knowledge, refresh } = useLearning();
  const route = useRoute();
  const text = copy.skillProfile;
  const [filter, setFilter] = useState<SkillFilter>("all");
  const [open, setOpen] = useState<Open>(null);
  const counts = skillStatusCounts(skills);
  const shown = filterSkills(skills, filter, locale);
  const firstReview = filterSkills(skills, "needs_review", locale)[0];
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  // Only shown skills stay selected, so a filter change or a removal never acts on hidden ones.
  const chosen = shown.filter((skill) => selected.has(skill.id)).map((skill) => skill.id);
  const allChosen = shown.length > 0 && chosen.length === shown.length;
  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  const toggleAll = () =>
    setSelected(allChosen ? new Set() : new Set(shown.map((skill) => skill.id)));
  const clearSelection = () => setSelected(new Set());

  // The assistant adds skills and sets their learning status through the normal API.
  useAssistantPage({
    services: {
      add_skill: async ({ name, status }) => {
        await session.api.createSkill({ name, status });
        await refresh("skills");
      },
      set_skill_status: async ({ skillIds, status }) => {
        await session.api.setSkillStatus({ ids: skillIds, status });
        await refresh("skills", "briefs");
      },
    },
  });

  // Opening a skill from a link: show its dialog once the skills are loaded.
  // `?add=skill` opens the add dialog, as the rail's "Add skill" does.
  const linked = route.query.get("skill");
  const adding = route.query.get("add") === "skill";
  useEffect(() => {
    if ((linked || adding) && loaded) {
      setOpen({ kind: "skill", id: linked });
      navigate(profilePath("skills"), { replace: true });
    }
  }, [adding, linked, loaded]);
  useEffect(() => {
    if (filter === "deferred" && counts.deferred === 0) {
      setFilter("all");
    }
  }, [counts.deferred, filter]);

  const close = () => setOpen(null);
  const openSkill =
    open?.kind === "skill" && open.id ? skills.find((skill) => skill.id === open.id) : null;
  const empty =
    loaded &&
    skills.length === 0 &&
    experience.length === 0 &&
    briefs.length === 0 &&
    roles.length === 0 &&
    knowledge.length === 0;

  return (
    <>
      <ProfileHead
        page="skills"
        actions={
          <>
            <button type="button" className="btn" onClick={() => setOpen({ kind: "import" })}>
              {text.importSkills}
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => setOpen({ kind: "skill", id: null })}
            >
              <Icon name="plus" size={15} /> {text.addSkill}
            </button>
          </>
        }
      />

      {empty ? (
        <section className="surface empty" aria-labelledby="skills-empty">
          <BrandMark size={56} />
          <h2 id="skills-empty">{copy.views.profile.emptyTitle}</h2>
          <p>{copy.views.profile.emptyText}</p>
          <div className="actionsrow">
            <button
              type="button"
              className="btn primary"
              onClick={() => setOpen({ kind: "import" })}
            >
              {copy.views.profile.emptyAction} <Icon name="next" size={14} />
            </button>
            <button type="button" className="btn" onClick={() => setOpen({ kind: "brief" })}>
              {copy.briefs.add}
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="tabs edu-tabs" role="group" aria-label={text.tableTitle}>
            {FILTERS.filter((entry) => entry !== "deferred" || counts.deferred > 0).map((entry) => (
              <button
                key={entry}
                type="button"
                className="chip"
                aria-pressed={filter === entry}
                onClick={() => {
                  setFilter(entry);
                  clearSelection();
                }}
              >
                {text.filters[entry]}
              </button>
            ))}
          </div>
          <section className="surface" aria-labelledby="skill-profile">
            <div className="part">
              <h2 id="skill-profile">{text.tableTitle}</h2>
              <span className="meta">{text.count(skills.length)}</span>
            </div>
            {chosen.length > 0 && <SkillSelectionBar ids={chosen} onClear={clearSelection} />}
            {shown.length === 0 ? (
              <p className="empty">
                {skills.length === 0 ? copy.views.profile.skillsEmpty : text.filterEmpty}
              </p>
            ) : (
              <div className="tablewrap">
                <table className="register edu-register">
                  <thead>
                    <tr>
                      <th scope="col">
                        <span className="skill-pick">
                          <input
                            type="checkbox"
                            checked={allChosen}
                            ref={(box) => {
                              if (box) {
                                box.indeterminate = chosen.length > 0 && !allChosen;
                              }
                            }}
                            onChange={toggleAll}
                            aria-label={text.selection.selectAll}
                          />
                          {text.columns.skill}
                        </span>
                      </th>
                      <th scope="col">{text.columns.level}</th>
                      <th scope="col">{text.columns.target}</th>
                      <th scope="col">{text.columns.status}</th>
                      <th scope="col">
                        <span className="sr">{text.columns.actions}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((skill) => (
                      <tr key={skill.id} className={selected.has(skill.id) ? "is-picked" : ""}>
                        <td>
                          <span className="skill-pick">
                            <input
                              type="checkbox"
                              checked={selected.has(skill.id)}
                              onChange={() => toggle(skill.id)}
                              aria-label={text.selection.select(skill.name)}
                            />
                            <span>
                              <button
                                type="button"
                                className="tabletitle"
                                onClick={() => setOpen({ kind: "skill", id: skill.id })}
                              >
                                <SkillIcon id={skill.id} color={skill.color} size={20} />{" "}
                                {skill.name}
                              </button>
                              <small>
                                <SourceLinks skill={skill} briefs={briefs} roles={roles} />
                              </small>
                              {skill.strategy && (
                                <small className="edu-tag active strategy-tag">
                                  {strategyTag(copy, locale, skill.strategy)}
                                </small>
                              )}
                            </span>
                          </span>
                        </td>
                        <td>
                          {text.levels[skill.level]}
                          <small className="edu-mobile-goal">
                            {text.goal(text.levels[skill.target])}
                          </small>
                        </td>
                        <td>{text.levels[skill.target]}</td>
                        <td>
                          <StatusTag status={skill.status} />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="chip edu-small"
                            onClick={() => setOpen({ kind: "skill", id: skill.id })}
                          >
                            {skill.status === "needs_review" ? text.review : text.edit}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {firstReview && (
            <div className="edu-review-line surface">
              <div>
                <span className="edu-signal" />
                <strong>{text.reviewLine(counts.needs_review)}</strong>
                <p>{text.reviewLineText}</p>
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => setOpen({ kind: "skill", id: firstReview.id })}
              >
                {text.reviewAction}
              </button>
            </div>
          )}
        </>
      )}

      {open?.kind === "skill" && (open.id === null || openSkill) && (
        <SkillDialog
          key={open.id ?? "new"}
          skill={openSkill ?? null}
          onClose={close}
          onOpen={(id) => setOpen({ kind: "skill", id })}
        />
      )}
      {open?.kind === "experience" && <ExperienceDialog entry={null} onClose={close} />}
      {open?.kind === "import" && (
        <CvImportDialog
          onClose={close}
          onManual={() => setOpen({ kind: "experience", id: null })}
        />
      )}
      {open?.kind === "brief" && <BriefDialog brief={null} onClose={close} />}
    </>
  );
}
