import { filterSkills, nextSession, sortSessions, type Skill } from "@llmon/shared";
import { useEffect, useRef, useState } from "react";
import { useLearning } from "../../lib/learning";
import { dayShort, durationText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { focusPath, freeFocusPath, linkHandler, navigate, profilePath } from "../../lib/router";
import { readStored, writeStored } from "../../lib/storage";
import { Dialog } from "../Dialog";
import { Icon } from "../Icon";
import { SkillIcon } from "../learn/ConceptIcon";
import { continueFreeFocus, minutesSpent, readFreeFocus, startFreeFocus } from "./focusState";

const SKILL_KEY = "llmon-focus-skill";
const DURATIONS = [25, 45, 60];

/**
 * Starts Focus from any page: a learning goal, then what to do with it. Every choice under the
 * goal starts at once: the free focus left unfinished in this tab, an open session of this week,
 * or a new free focus.
 */
export function FocusStartDialog({
  skillId,
  onClose,
}: {
  /** The goal to begin with, for example from its own Focus button. */
  skillId: string | null;
  onClose: () => void;
}) {
  const { copy, locale } = usePreferences();
  const { skills, sessions, today, now, loaded } = useLearning();
  const text = copy.focus.starting;
  const goals = filterSkills(skills, "learning", locale);
  const [chosen, setChosen] = useState<string | null>(null);
  const upcoming = nextSession(sessions, today, now)?.skillId;
  const goal =
    [chosen, skillId, readStored(SKILL_KEY), upcoming]
      .map((id) => goals.find((entry) => entry.id === id))
      .find(Boolean) ?? goals[0];
  // In a long list the chosen goal may be further down.
  const list = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    list.current?.querySelector(".is-chosen")?.scrollIntoView({ block: "nearest" });
  }, [loaded]);
  const addSkill = profilePath("skills", { add: "skill" });

  function open(skill: Skill, path: string) {
    writeStored(SKILL_KEY, skill.id);
    onClose();
    navigate(path);
  }

  if (!goal) {
    return (
      <Dialog title={text.title} onClose={onClose}>
        {loaded && (
          <>
            <p>{text.noGoals}</p>
            <a
              className="btn primary"
              href={addSkill}
              onClick={(event) => {
                linkHandler(addSkill)(event);
                onClose();
              }}
            >
              <Icon name="plus" size={14} /> {copy.nav.addSkill}
            </a>
          </>
        )}
      </Dialog>
    );
  }

  const unfinished = readFreeFocus(goal.id);
  const planned = sortSessions(
    sessions.filter((session) => session.skillId === goal.id && !session.done),
  );
  return (
    <Dialog title={text.title} onClose={onClose}>
      <fieldset ref={list} className="focus-goals">
        <legend>{text.goal}</legend>
        {goals.map((skill) => (
          <label key={skill.id} className={skill.id === goal.id ? "is-chosen" : undefined}>
            <input
              type="radio"
              name="focus-goal"
              checked={skill.id === goal.id}
              onChange={() => setChosen(skill.id)}
            />
            <SkillIcon color={skill.color} />
            <span>{skill.name}</span>
          </label>
        ))}
      </fieldset>
      {unfinished && (
        <section className="focus-choices" aria-labelledby="focus-unfinished">
          <h3 id="focus-unfinished">{text.unfinished}</h3>
          <button
            type="button"
            className="sheet-choice"
            onClick={() => {
              continueFreeFocus(goal.id);
              open(goal, freeFocusPath(goal.id));
            }}
          >
            <Icon name="play" size={16} />
            <span>
              <strong>{text.resume}</strong>
              <small>
                {text.spent(
                  durationText(copy, minutesSpent(unfinished)),
                  durationText(copy, unfinished.free.minutes),
                )}
              </small>
            </span>
          </button>
        </section>
      )}
      {planned.length > 0 && (
        <section className="focus-choices" aria-labelledby="focus-planned">
          <h3 id="focus-planned">{text.planned}</h3>
          {planned.map((session) => (
            <button
              type="button"
              key={session.id}
              className="sheet-choice"
              onClick={() => open(goal, focusPath(session.id))}
            >
              <Icon name="focus" size={16} />
              <span>
                <strong>{session.title}</strong>
                <small>
                  {dayShort(locale, session.date)} · {session.start} ·{" "}
                  {durationText(copy, session.minutes)}
                </small>
              </span>
            </button>
          ))}
        </section>
      )}
      <section className="focus-choices" aria-labelledby="focus-free">
        <h3 id="focus-free">{copy.focus.free.title}</h3>
        <p>{text.freeHint}</p>
        <div className="focus-durations">
          {DURATIONS.map((minutes) => (
            <button
              type="button"
              key={minutes}
              className={`btn ${planned.length === 0 && !unfinished ? "primary" : "secondary"}`}
              aria-label={text.startFree(durationText(copy, minutes))}
              onClick={() => {
                startFreeFocus(goal.id, minutes);
                open(goal, freeFocusPath(goal.id));
              }}
            >
              <Icon name="play" size={14} /> {durationText(copy, minutes)}
            </button>
          ))}
        </div>
      </section>
    </Dialog>
  );
}
