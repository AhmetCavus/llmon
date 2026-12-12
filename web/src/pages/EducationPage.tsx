import { useEffect, useState } from "react";
import { goalClass, GoalDot } from "../components/learn/GoalTag";
import {
  filterSkills,
  prioritySessions,
  scheduledMinutes,
  type Resource,
  type Session,
} from "@llmon/shared";
import { BrandMark } from "../components/BrandMark";
import { confirmAction } from "../components/Dialog";
import { Icon } from "../components/Icon";
import { PlanBuilderDialog } from "../components/plan/PlanBuilderDialog";
import { SessionDialog } from "../components/plan/SessionDialog";
import { SessionRows } from "../components/plan/SessionRows";
import { useAssistantPage } from "../lib/assistant";
import { useLearning } from "../lib/learning";
import { useNotice } from "../lib/notice";
import { dayLabel, dayNumber, dayShort, durationText, weekRange } from "../lib/plan";
import { usePreferences } from "../lib/preferences";
import { focusPath, linkHandler, navigate, profilePath, useRoute } from "../lib/router";

type Tab = "week" | "priorities" | "resources";
const TABS: Tab[] = ["week", "priorities", "resources"];

type Open =
  { kind: "build"; skillId?: string } | { kind: "add" } | { kind: "session"; id: string } | null;

/**
 * The Education Plan from the design kit: this week's sessions and those postponed to next week (Week), open sessions by
 * priority (Priorities) and the resources kept from plans (Resources). "Build a plan" turns
 * a learning goal into sessions; `?session=<id>` opens a session, as the Dashboard links it.
 */
export function EducationPage() {
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const {
    session,
    loaded,
    skills,
    sessions,
    nextSessions,
    resources,
    week,
    nextWeek,
    today,
    refresh,
    failure,
  } = useLearning();
  const route = useRoute();
  const text = copy.plan;
  const view = copy.views.education;
  const [tab, setTab] = useState<Tab>("week");
  const [open, setOpen] = useState<Open>(null);
  const goals = filterSkills(skills, "learning", locale);
  const openSessions = sessions.filter((entry) => !entry.done);
  const remaining = openSessions.length;
  const [postponing, setPostponing] = useState(false);

  const linked = route.query.get("session");
  useEffect(() => {
    if (linked && loaded) {
      setOpen({ kind: "session", id: linked });
      navigate("/education", { replace: true });
    }
  }, [linked, loaded]);

  const openSession = (id: string) => setOpen({ kind: "session", id });
  const openFocus = (id: string) => navigate(focusPath(id));
  const current =
    open?.kind === "session"
      ? ([...sessions, ...nextSessions].find((entry) => entry.id === open.id) ?? null)
      : null;

  // The assistant opens the plan builder for a goal and completes sessions of this week.
  useAssistantPage({
    services: {
      build_plan: (skillId) => setOpen({ kind: "build", skillId }),
      complete_session: async (sessionId) => {
        const entry = sessions.find((candidate) => candidate.id === sessionId);
        if (!entry) {
          throw new Error("unknown session");
        }
        const { date, start, minutes, priority } = entry;
        await session.api.updateSession(entry.id, {
          today,
          date,
          start,
          minutes,
          priority,
          done: true,
        });
        await refresh("sessions");
      },
    },
  });

  /** Moves open sessions to next week and says where a single one went. */
  async function postpone(moving: readonly Session[]) {
    setPostponing(true);
    try {
      const moved = await session.api.postponeSessions({
        today,
        ids: moving.map((entry) => entry.id),
      });
      await refresh("sessions");
      const only = moved.length === 1 ? moved[0] : undefined;
      notify(
        only
          ? text.postponed(only.title, `${dayLabel(locale, only.date)}, ${only.start}`)
          : text.postponedMany(moved.length),
      );
    } catch (error) {
      notify(failure(error));
    } finally {
      setPostponing(false);
    }
  }

  function postponeOpen() {
    if (confirmAction(text.postponeConfirm(remaining))) {
      void postpone(openSessions);
    }
  }

  async function removeResource(resource: Resource) {
    if (!confirmAction(text.removeResourceConfirm(resource.title))) {
      return;
    }
    try {
      await session.api.deleteResource(resource.id);
      await refresh("resources");
      notify(text.resourceRemoved);
    } catch (error) {
      notify(failure(error));
    }
  }

  const weekView = (
    <>
      <section className="surface" aria-labelledby="plan-week">
        <div className="part">
          <h2 id="plan-week">{weekRange(locale, week)}</h2>
          <span className="meta">
            {text.scheduled(durationText(copy, scheduledMinutes(sessions)))}
          </span>
        </div>
        <div className="edu-week" aria-label={text.weekLabel}>
          {week.map((date) => (
            <div key={date} className={`edu-day ${date === today ? "edu-today" : ""}`}>
              <div className="edu-day-head">
                <span>{dayShort(locale, date)}</span>
                <b>{dayNumber(date)}</b>
              </div>
              <div className="edu-day-events">
                {sessions
                  .filter((entry) => entry.date === date)
                  .map((entry) => (
                    <button
                      type="button"
                      key={entry.id}
                      className={`edu-event ${goalClass(skills.find((skill) => skill.id === entry.skillId)?.color)} ${entry.done ? "is-done" : ""}`}
                      onClick={() => openSession(entry.id)}
                      aria-label={`${entry.title}, ${dayShort(locale, date)} ${entry.start}`}
                    >
                      <b>{entry.start}</b>
                      <span>{durationText(copy, entry.minutes)}</span>
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="surface" aria-labelledby="plan-sessions">
        <div className="part">
          <h2 id="plan-sessions">{text.sessionsTitle}</h2>
          <span className="meta">{text.remaining(remaining)}</span>
        </div>
        {sessions.length === 0 && goals.length > 0 ? (
          <div className="empty plan-empty">
            <h3>{text.noSessionsTitle}</h3>
            <p>{text.noSessionsText}</p>
            <button
              type="button"
              className="btn primary"
              onClick={() => setOpen({ kind: "build" })}
            >
              {text.build} <Icon name="next" size={14} />
            </button>
          </div>
        ) : (
          <SessionRows
            sessions={sessions}
            skills={skills}
            onOpen={openSession}
            onFocus={openFocus}
            onPostpone={(entry) => void postpone([entry])}
            postponing={postponing}
            empty={text.noSessionsText}
          />
        )}
        {remaining > 0 && (
          <div className="actionsrow">
            <button
              type="button"
              className="btn edu-small"
              disabled={postponing}
              onClick={postponeOpen}
            >
              <Icon name="postpone" size={16} /> {text.postponeOpen}
            </button>
          </div>
        )}
      </section>
      {nextSessions.length > 0 && (
        <section className="surface" aria-labelledby="plan-next-week">
          <div className="part">
            <h2 id="plan-next-week">{text.nextWeekTitle(weekRange(locale, nextWeek))}</h2>
            <span className="meta">
              {text.scheduled(durationText(copy, scheduledMinutes(nextSessions)))}
            </span>
          </div>
          <SessionRows
            sessions={nextSessions}
            skills={skills}
            onOpen={openSession}
            empty={text.noSessionsText}
          />
        </section>
      )}
    </>
  );

  const prioritiesView = (
    <section className="surface" aria-labelledby="plan-priorities">
      <div className="part">
        <h2 id="plan-priorities">{text.prioritiesTitle}</h2>
        <span className="meta">{text.prioritiesNote}</span>
      </div>
      <SessionRows
        sessions={prioritySessions(sessions)}
        skills={skills}
        onOpen={openSession}
        onFocus={openFocus}
        onPostpone={(entry) => void postpone([entry])}
        postponing={postponing}
        showPriority
        empty={text.noOpen}
      />
    </section>
  );

  const groups = skills
    .map((skill) => ({ skill, items: resources.filter((entry) => entry.skillId === skill.id) }))
    .filter((group) => group.items.length > 0);
  const resourcesView =
    groups.length === 0 ? (
      <p className="surface hint">{text.noResources}</p>
    ) : (
      groups.map(({ skill, items }) => (
        <section className="surface" key={skill.id} aria-labelledby={`resources-${skill.id}`}>
          <div className="part">
            <h2 id={`resources-${skill.id}`} className="goal-heading">
              <GoalDot color={skill.color} />
              {skill.name}
            </h2>
          </div>
          {items.map((resource) => (
            <article className="evidence" key={resource.id}>
              <span className="tiny">
                {text.builder.kinds[resource.kind]} · {resource.provider}
              </span>
              <h3>
                {resource.title}
                <span className="edu-tag review">{text.builder.unverified}</span>
              </h3>
              <p>{resource.why}</p>
              <div className="actionsrow">
                <a className="btn" href={resource.url} target="_blank" rel="noopener noreferrer">
                  {text.openLink} ↗
                </a>
                <button
                  type="button"
                  className="btn edu-small"
                  onClick={() => void removeResource(resource)}
                >
                  {text.removeResource}
                </button>
              </div>
            </article>
          ))}
        </section>
      ))
    );

  return (
    <>
      <div className="work-head">
        <div>
          <h1>{view.title}</h1>
          <p>{view.lead}</p>
        </div>
        {goals.length > 0 && (
          <div className="actionsrow edu-actions">
            <button type="button" className="btn" onClick={() => setOpen({ kind: "add" })}>
              <Icon name="plus" size={15} /> {text.addSession}
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => setOpen({ kind: "build" })}
            >
              {text.build}
            </button>
          </div>
        )}
      </div>
      {loaded && goals.length === 0 && (
        <section className="surface empty" aria-labelledby="plan-no-goals">
          <BrandMark size={56} />
          <h2 id="plan-no-goals">{text.noGoalsTitle}</h2>
          <p>{text.noGoalsText}</p>
          <a
            className="btn primary"
            href={profilePath("skills")}
            onClick={linkHandler(profilePath("skills"))}
          >
            {text.noGoalsAction} <Icon name="next" size={14} />
          </a>
        </section>
      )}
      {(goals.length > 0 || sessions.length > 0 || resources.length > 0) && (
        <>
          <div className="tabs edu-tabs" role="group" aria-label={text.tabsLabel}>
            {TABS.map((entry) => (
              <button
                type="button"
                key={entry}
                className={`chip ${tab === entry ? "on" : ""}`}
                aria-pressed={tab === entry}
                onClick={() => setTab(entry)}
              >
                {text.tabs[entry]}
              </button>
            ))}
          </div>
          {tab === "week" ? weekView : tab === "priorities" ? prioritiesView : resourcesView}
        </>
      )}
      {open?.kind === "build" && (
        <PlanBuilderDialog skillId={open.skillId} onClose={() => setOpen(null)} />
      )}
      {open?.kind === "add" && <SessionDialog session={null} onClose={() => setOpen(null)} />}
      {open?.kind === "session" && current && (
        <SessionDialog session={current} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
