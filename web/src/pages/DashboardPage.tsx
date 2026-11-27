import { useState } from "react";
import { filterSkills, skillStatusCounts } from "@llmon/shared";
import { BrandMark } from "../components/BrandMark";
import { Icon } from "../components/Icon";
import { BriefDialog } from "../components/learn/BriefDialog";
import { BriefList } from "../components/learn/BriefList";
import { sourceLabel, StatusTag } from "../components/learn/parts";
import { useLearning } from "../lib/learning";
import { usePreferences } from "../lib/preferences";
import { linkHandler } from "../lib/router";

/**
 * The Dashboard: skills that need review with the next one, the learner's briefs with
 * their review progress, and "Add project brief". Sessions arrive with the education plan.
 * Until the learner has a skill, an experience entry or a brief, the empty state stays.
 */
export function DashboardPage() {
  const { copy, locale } = usePreferences();
  const { loaded, skills, experience, briefs } = useLearning();
  const [adding, setAdding] = useState(false);
  const text = copy.dashboardCards;
  const view = copy.views.dashboard;
  const counts = skillStatusCounts(skills);
  const next = filterSkills(skills, "needs_review", locale)[0];
  const empty = loaded && skills.length === 0 && experience.length === 0 && briefs.length === 0;
  const nextHref = next ? `/skills?${new URLSearchParams({ skill: next.id })}` : "/skills";

  return (
    <>
      <div className="work-head">
        <div>
          <h1>{view.title}</h1>
          <p>{view.lead}</p>
        </div>
        <button type="button" className="btn primary" onClick={() => setAdding(true)}>
          <Icon name="plus" size={15} /> {copy.briefs.add}
        </button>
      </div>
      {empty ? (
        <section className="surface empty" aria-labelledby="dashboard-empty">
          <BrandMark size={56} />
          <h2 id="dashboard-empty">{view.emptyTitle}</h2>
          <p>{view.emptyText}</p>
          <button type="button" className="btn primary" onClick={() => setAdding(true)}>
            {view.emptyAction} <Icon name="next" size={14} />
          </button>
        </section>
      ) : (
        <>
          <div className="stats">
            <a className="stat" href={nextHref} onClick={linkHandler(nextHref)}>
              <span>{text.skillsToReview}</span>
              <strong>{counts.needs_review}</strong>
            </a>
            <a className="stat" href="/skills" onClick={linkHandler("/skills")}>
              <span>{text.learning}</span>
              <strong className="goodtext">{counts.learning}</strong>
            </a>
            <a className="stat" href="/skills" onClick={linkHandler("/skills")}>
              <span>{text.established}</span>
              <strong>{counts.established}</strong>
            </a>
          </div>
          {next ? (
            <article className="card" aria-labelledby="next-review">
              <div className="card-top">
                <BrandMark size={40} />
                <div>
                  <StatusTag status="needs_review" />
                  <h3 id="next-review">{next.name}</h3>
                </div>
              </div>
              <p className="meta">{sourceLabel(copy, next, briefs)}</p>
              <div className="next dash-next">
                <span className="tiny">{text.nextReview}</span>
                <div className="part">
                  <strong>{copy.skillProfile.reviewLineText}</strong>
                  <a className="btn" href={nextHref} onClick={linkHandler(nextHref)}>
                    <Icon name="skills" size={15} /> {text.reviewAction}
                  </a>
                </div>
              </div>
            </article>
          ) : (
            <p className="surface hint">{text.noReview}</p>
          )}
          <BriefList onAdd={() => setAdding(true)} />
        </>
      )}
      {adding && <BriefDialog brief={null} onClose={() => setAdding(false)} />}
    </>
  );
}
