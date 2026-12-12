import type { Session, Skill } from "@llmon/shared";
import { Icon } from "../Icon";
import { usePreferences } from "../../lib/preferences";
import { GoalTag } from "../learn/GoalTag";
import { dayShort, durationText } from "../../lib/plan";

/**
 * The kit's session list: number, title with its goal, day and time, and Done or the row's
 * icon buttons (Focus and Postpone, when offered, and Edit). Priorities shows each session's priority as a
 * tag.
 */
export function SessionRows({
  sessions,
  skills,
  onOpen,
  onFocus,
  onPostpone,
  postponing = false,
  showPriority = false,
  empty,
}: {
  sessions: readonly Session[];
  skills: readonly Skill[];
  onOpen: (id: string) => void;
  onFocus?: (id: string) => void;
  onPostpone?: (session: Session) => void;
  /** While sessions are being moved, no other move can start. */
  postponing?: boolean;
  showPriority?: boolean;
  empty: string;
}) {
  const { copy, locale } = usePreferences();
  if (sessions.length === 0) {
    return <p className="empty">{empty}</p>;
  }
  return (
    <>
      {sessions.map((session, index) => {
        const skill = skills.find((entry) => entry.id === session.skillId);
        const priority = copy.plan.priorities[session.priority];
        return (
          <div className="edu-session" key={session.id}>
            <span className="edu-index" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="edu-session-main">
              <button type="button" className="tabletitle" onClick={() => onOpen(session.id)}>
                {session.title}
              </button>
              <small className="edu-session-meta">
                {skill && <GoalTag name={skill.name} color={skill.color} />}
                {session.steps.length > 0 && copy.plan.session.stepCount(session.steps.length)}
              </small>
              {showPriority && (
                <span className={`edu-tag ${session.priority === "high" ? "review" : ""}`}>
                  {copy.plan.priorityTag(priority)}
                </span>
              )}
            </div>
            <div className="edu-time">
              <strong>
                {dayShort(locale, session.date)} · {session.start}
              </strong>
              <small>{durationText(copy, session.minutes)}</small>
            </div>
            {session.done ? (
              <span className="edu-tag known">{copy.plan.done}</span>
            ) : (
              <div className="edu-row-actions">
                {onFocus && (
                  <button
                    type="button"
                    className="icon-btn edu-row-action"
                    onClick={() => onFocus(session.id)}
                    aria-label={`${copy.focus.open}: ${session.title}`}
                    title={`${copy.focus.open}: ${session.title}`}
                  >
                    <Icon name="focus" size={16} />
                  </button>
                )}
                {onPostpone && (
                  <button
                    type="button"
                    className="icon-btn edu-row-action"
                    disabled={postponing}
                    onClick={() => onPostpone(session)}
                    aria-label={`${copy.plan.postpone}: ${session.title}`}
                    title={`${copy.plan.postpone}: ${session.title}`}
                  >
                    <Icon name="postpone" size={16} />
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn edu-row-action"
                  onClick={() => onOpen(session.id)}
                  aria-label={`${copy.plan.edit}: ${session.title}`}
                  title={`${copy.plan.edit}: ${session.title}`}
                >
                  <Icon name="edit" size={16} />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
