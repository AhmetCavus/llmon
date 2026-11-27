import { useEffect, useState } from "react";
import { filterSkills, skillStatusCounts, type SkillFilter } from "@llmon/shared";
import { BrandMark } from "../components/BrandMark";
import { Icon } from "../components/Icon";
import { BriefDialog } from "../components/learn/BriefDialog";
import { BriefList } from "../components/learn/BriefList";
import { CvImportDialog } from "../components/learn/CvImportDialog";
import { ExperienceDialog } from "../components/learn/ExperienceDialog";
import { experienceTitle, period, sourceLabel, StatusTag } from "../components/learn/parts";
import { SkillDialog } from "../components/learn/SkillDialog";
import { useLearning } from "../lib/learning";
import { usePreferences } from "../lib/preferences";
import { navigate, useRoute } from "../lib/router";

type Open =
  | { kind: "skill"; id: string | null }
  | { kind: "experience"; id: string | null }
  | { kind: "import" }
  | { kind: "brief" }
  | null;

const FILTERS: SkillFilter[] = ["all", "learning", "needs_review", "established", "deferred"];

/**
 * The Skills page from the design kit: filters, the skill register, the review line, and
 * below it the learner's briefs and experience. `?skill=<id>` opens a skill's dialog, so the
 * Dashboard and the rail's goals lead straight to a skill; `?add=skill` opens "Add skill".
 */
export function SkillsPage() {
  const { copy, locale } = usePreferences();
  const { loaded, skills, experience, briefs } = useLearning();
  const route = useRoute();
  const text = copy.skillProfile;
  const [filter, setFilter] = useState<SkillFilter>("all");
  const [open, setOpen] = useState<Open>(null);
  const counts = skillStatusCounts(skills);
  const shown = filterSkills(skills, filter, locale);
  const firstReview = filterSkills(skills, "needs_review", locale)[0];

  // Opening a skill from a link: show its dialog once the skills are loaded.
  // `?add=skill` opens the add dialog, as the rail's "Add skill" does.
  const linked = route.query.get("skill");
  const adding = route.query.get("add") === "skill";
  useEffect(() => {
    if ((linked || adding) && loaded) {
      setOpen({ kind: "skill", id: linked });
      navigate("/skills", { replace: true });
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
  const openEntry =
    open?.kind === "experience" && open.id
      ? experience.find((entry) => entry.id === open.id)
      : null;
  const empty = loaded && skills.length === 0 && experience.length === 0 && briefs.length === 0;

  return (
    <>
      <div className="work-head">
        <div>
          <h1>{text.title}</h1>
          <p>{text.lead}</p>
        </div>
        <div className="actionsrow">
          <button type="button" className="btn" onClick={() => setOpen({ kind: "import" })}>
            {text.importSkills}
          </button>
          <button type="button" className="btn" onClick={() => setOpen({ kind: "brief" })}>
            {text.addBrief}
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => setOpen({ kind: "skill", id: null })}
          >
            <Icon name="plus" size={15} /> {text.addSkill}
          </button>
        </div>
      </div>

      {empty ? (
        <section className="surface empty" aria-labelledby="skills-empty">
          <BrandMark size={56} />
          <h2 id="skills-empty">{copy.views.skills.emptyTitle}</h2>
          <p>{copy.views.skills.emptyText}</p>
          <button type="button" className="btn primary" onClick={() => setOpen({ kind: "import" })}>
            {copy.views.skills.emptyAction} <Icon name="next" size={14} />
          </button>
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
                onClick={() => setFilter(entry)}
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
            {shown.length === 0 ? (
              <p className="empty">{text.filterEmpty}</p>
            ) : (
              <div className="tablewrap">
                <table className="register edu-register">
                  <thead>
                    <tr>
                      <th scope="col">{text.columns.skill}</th>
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
                      <tr key={skill.id}>
                        <td>
                          <button
                            type="button"
                            className="tabletitle"
                            onClick={() => setOpen({ kind: "skill", id: skill.id })}
                          >
                            {skill.name}
                          </button>
                          <small>{sourceLabel(copy, skill, briefs)}</small>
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
          <BriefList onAdd={() => setOpen({ kind: "brief" })} />
          <section className="surface" aria-labelledby="experience-list">
            <div className="part">
              <h2 id="experience-list">{copy.experience.title}</h2>
              <div className="actionsrow">
                <span className="meta">{copy.experience.count(experience.length)}</span>
                <button
                  type="button"
                  className="chip edu-small"
                  onClick={() => setOpen({ kind: "experience", id: null })}
                >
                  <Icon name="plus" size={13} /> {copy.experience.add}
                </button>
              </div>
            </div>
            {experience.length === 0 ? (
              <p className="empty">{copy.experience.empty}</p>
            ) : (
              experience.map((entry) => (
                <div className="row" key={entry.id}>
                  <div>
                    <button
                      type="button"
                      className="tabletitle"
                      onClick={() => setOpen({ kind: "experience", id: entry.id })}
                    >
                      {experienceTitle(entry)}
                    </button>
                    <small>
                      {[period(copy, entry), entry.skills.join(", ")].filter(Boolean).join(" · ")}
                    </small>
                  </div>
                  <span className="tag">{copy.experience.source[entry.source]}</span>
                </div>
              ))
            )}
          </section>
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
      {open?.kind === "experience" && (open.id === null || openEntry) && (
        <ExperienceDialog entry={openEntry ?? null} onClose={close} />
      )}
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
