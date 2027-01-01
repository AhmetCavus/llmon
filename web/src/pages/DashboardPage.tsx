import { useState } from "react";
import { GoalTag } from "../components/learn/GoalTag";
import { filterSkills, nextSession, scheduledMinutes, skillStatusCounts } from "@llmon/shared";
import { BrandMark } from "../components/BrandMark";
import { Icon } from "../components/Icon";
import { DueLines } from "../components/practice/DueLines";
import { BriefDialog } from "../components/learn/BriefDialog";
import { BriefList } from "../components/learn/BriefList";
import { sourceLabel, StatusTag } from "../components/learn/parts";
import { useFocusStart } from "../lib/focusStart";
import { useLearning } from "../lib/learning";
import { usePreferences } from "../lib/preferences";
import { dayShort, durationText, STATE_TONE, stateOf, whenText } from "../lib/plan";
import { focusPath, linkHandler, profilePath } from "../lib/router";

/**
 * The Dashboard: the learning cards and questions that are due, time planned this week, the next open session ("Up next") next to the next
 * skill to review, this week's sessions with their state, the learner's briefs with their
 * review progress, and "Add project brief". Until the learner has a skill, an experience entry
 * or a brief, the empty state stays.
 */
export function DashboardPage() {
  const { copy, locale } = usePreferences();
  const { loaded, skills, experience, briefs, roles, sessions, today, now } = useLearning();
  const [adding, setAdding] = useState(false);
  const startFocus = useFocusStart();
  const text = copy.dashboardCards;
  const view = copy.views.dashboard;
  const counts = skillStatusCounts(skills);
  const next = filterSkills(skills, "needs_review", locale)[0];
  const empty = loaded && skills.length === 0 && experience.length === 0 && briefs.length === 0;
  const skillsHref = profilePath("skills");
  const nextHref = next ? profilePath("skills", { skill: next.id }) : skillsHref;
  const upNext = nextSession(sessions, today, now);
  const sessionHref = (id: string) => `/education?${new URLSearchParams({ session: id })}`;
  const goalTag = (skillId: string) => {
    const skill = skills.find((entry) => entry.id === skillId);
    return skill ? <GoalTag name={skill.name} color={skill.color} /> : null;
  };

  return (
    <>
      <div className="work-head">
        <div>
          <h1>{view.title}</h1>
          <p>{view.lead}</p>
        </div>
        <div className="actionsrow edu-actions">
          <button
            type="button"
            className={`btn ${counts.learning > 0 ? "" : "primary"}`}
            onClick={() => setAdding(true)}
          >
            <Icon name="plus" size={15} /> {copy.briefs.add}
          </button>
          {counts.learning > 0 && (
            <button type="button" className="btn primary" onClick={() => startFocus()}>
              <Icon name="focus" size={15} /> {copy.focus.starting.title}
            </button>
          )}
        </div>
      </div>
      <DueLines />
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
            <a className="stat" href="/education" onClick={linkHandler("/education")}>
              <span>{text.plannedThisWeek}</span>
              <strong>{durationText(copy, scheduledMinutes(sessions))}</strong>
            </a>
            <a className="stat" href={nextHref} onClick={linkHandler(nextHref)}>
              <span>{text.skillsToReview}</span>
              <strong>{counts.needs_review}</strong>
            </a>
            <a className="stat" href={skillsHref} onClick={linkHandler(skillsHref)}>
              <span>{text.learning}</span>
              <strong>{counts.learning}</strong>
            </a>
          </div>
          <h2 className="due-group">{text.upNext}</h2>
          <div className="dual">
            {upNext ? (
              <article className="card dash-card" aria-labelledby="next-session">
                <div className="card-top">
                  <BrandMark size={40} />
                  <div>
                    <span className="tag accent">{whenText(copy, locale, upNext, today)}</span>
                    <h3 id="next-session">{upNext.title}</h3>
                  </div>
                </div>
                <p className="meta">
                  {goalTag(upNext.skillId)} {durationText(copy, upNext.minutes)}
                </p>
                <div className="next dash-next">
                  <span className="tiny">{text.educationPlan}</span>
                  <div className="part">
                    <strong>{text.nextBlock}</strong>
                    <div className="dash-buttons">
                      <a
                        className="btn"
                        href={sessionHref(upNext.id)}
                        onClick={linkHandler(sessionHref(upNext.id))}
                      >
                        <Icon name="education" size={15} /> {text.openSession}
                      </a>
                      <a
                        className="btn secondary"
                        href={focusPath(upNext.id)}
                        onClick={linkHandler(focusPath(upNext.id))}
                      >
                        <Icon name="focus" size={15} /> {copy.focus.open}
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            ) : (
              <article className="card dash-card" aria-labelledby="next-session">
                <div className="card-top">
                  <BrandMark size={40} />
                  <h3 id="next-session">{text.nothingPlanned}</h3>
                </div>
                <div className="next dash-next">
                  <span className="tiny">{text.educationPlan}</span>
                  <div className="part">
                    <a className="btn" href="/education" onClick={linkHandler("/education")}>
                      <Icon name="education" size={15} /> {text.planAction}
                    </a>
                  </div>
                </div>
              </article>
            )}
            {next ? (
              <article className="card dash-card" aria-labelledby="next-review">
                <div className="card-top">
                  <BrandMark size={40} />
                  <div>
                    <StatusTag status="needs_review" />
                    <h3 id="next-review">{next.name}</h3>
                  </div>
                </div>
                <p className="meta">{sourceLabel(copy, next, briefs, roles)}</p>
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
              <article className="card dash-card" aria-labelledby="next-review">
                <div className="card-top">
                  <BrandMark size={40} />
                  <h3 id="next-review">{text.noReview}</h3>
                </div>
                <div className="next dash-next">
                  <span className="tiny">{text.nextReview}</span>
                  <div className="part">
                    <a className="btn" href={skillsHref} onClick={linkHandler(skillsHref)}>
                      <Icon name="skills" size={15} /> {text.allSkills}
                    </a>
                  </div>
                </div>
              </article>
            )}
          </div>
          {sessions.length > 0 && (
            <section className="surface dash-list" aria-labelledby="week-learning">
              <div className="part">
                <h2 id="week-learning">{text.weekLearning}</h2>
                <a className="btn" href="/education" onClick={linkHandler("/education")}>
                  {text.fullPlan} <Icon name="next" size={14} />
                </a>
              </div>
              {sessions.map((session) => {
                const state = stateOf(session, today);
                return (
                  <div className="row" key={session.id}>
                    <div>
                      <a
                        className="tabletitle"
                        href={sessionHref(session.id)}
                        onClick={linkHandler(sessionHref(session.id))}
                      >
                        {session.title}
                      </a>
                      <small>{goalTag(session.skillId)}</small>
                    </div>
                    <span className={`edu-tag ${STATE_TONE[state]}`}>
                      {copy.plan.states[state]}
                    </span>
                    <span className="meta daybar">
                      {dayShort(locale, session.date)} {session.start}
                    </span>
                  </div>
                );
              })}
            </section>
          )}
          <BriefList onAdd={() => setAdding(true)} />
        </>
      )}
      {adding && <BriefDialog brief={null} onClose={() => setAdding(false)} />}
    </>
  );
}
