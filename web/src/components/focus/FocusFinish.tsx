import { PLAN_LIMITS, type Material } from "@llmon/shared";
import { useState } from "react";
import { durationText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { LinkPicker } from "../materials/LinkPicker";

export type FinishChoice = {
  ids: string[];
  skillIds: string[];
  roleIds: string[];
  /** The session is complete, or the time of a free focus counts. */
  complete: boolean;
  /** What a free focus was about; may be empty. */
  title: string;
};

/**
 * The last step of a focus: the session's materials (all ticked), the skills and roles to
 * assign them to (the session's own skill chosen already) and "Session complete". A free focus asks
 * instead whether its time counts, and under which title.
 */
export function FocusFinish({
  notes,
  skillId,
  spent,
  busy,
  error,
  onBack,
  onConfirm,
}: {
  notes: readonly Material[];
  skillId: string | null;
  /** The minutes of a free focus; null for a session. */
  spent: number | null;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onConfirm: (choice: FinishChoice) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.focus.finish;
  const [ids, setIds] = useState(() => notes.map((note) => note.id));
  const [skillIds, setSkillIds] = useState<string[]>(skillId ? [skillId] : []);
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const isFree = spent !== null;
  const canCount = isFree && spent >= PLAN_LIMITS.minMinutes;
  const [complete, setComplete] = useState(canCount);
  const [title, setTitle] = useState("");
  return (
    <form
      className="focus-finish"
      onSubmit={(event) => {
        event.preventDefault();
        onConfirm({ ids, skillIds, roleIds, complete, title });
      }}
    >
      <h3>{text.title}</h3>
      <p>{isFree ? text.freeLead : text.lead}</p>
      <fieldset>
        <legend>{text.materials}</legend>
        {notes.length === 0 ? (
          <p className="meta">{isFree ? text.freeNone : text.none}</p>
        ) : (
          <ul className="focus-finish-list">
            {notes.map((note) => (
              <li key={note.id}>
                <label>
                  <input
                    type="checkbox"
                    checked={ids.includes(note.id)}
                    onChange={(event) =>
                      setIds(
                        event.target.checked
                          ? [...ids, note.id]
                          : ids.filter((id) => id !== note.id),
                      )
                    }
                  />
                  {note.label}
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      {notes.length > 0 && (
        <LinkPicker
          skillIds={skillIds}
          roleIds={roleIds}
          onSkills={setSkillIds}
          onRoles={setRoleIds}
        />
      )}
      {isFree && !canCount ? (
        <p className="meta">{text.tooShort(durationText(copy, PLAN_LIMITS.minMinutes))}</p>
      ) : (
        <label className="focus-complete">
          <input
            type="checkbox"
            checked={complete}
            onChange={(event) => setComplete(event.target.checked)}
          />
          {isFree ? text.count(durationText(copy, spent)) : text.complete}
        </label>
      )}
      {canCount && complete && (
        <label className="focus-title">
          {text.about}
          <input
            className="in"
            maxLength={PLAN_LIMITS.title}
            value={title}
            placeholder={copy.focus.free.title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
      )}
      {error && (
        <p className="danger" role="alert">
          {error}
        </p>
      )}
      <footer className="actionsrow">
        {/* Completing the session is completed learning, so the button turns to success. */}
        <button type="submit" className={`btn ${complete ? "success" : "primary"}`} disabled={busy}>
          {text.confirm}
        </button>
        <button type="button" className="btn" onClick={onBack} disabled={busy}>
          {text.back}
        </button>
      </footer>
    </form>
  );
}
