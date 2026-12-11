import type { Material } from "@llmon/shared";
import { useState } from "react";
import { usePreferences } from "../../lib/preferences";
import { LinkPicker } from "../materials/LinkPicker";

export type FinishChoice = {
  ids: string[];
  skillIds: string[];
  roleIds: string[];
  complete: boolean;
};

/**
 * The last step of a focus: the session's materials (all ticked), the skills and roles to
 * assign them to (the session's own skill chosen already) and "Session complete".
 */
export function FocusFinish({
  notes,
  skillId,
  busy,
  error,
  onBack,
  onConfirm,
}: {
  notes: readonly Material[];
  skillId: string | null;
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
  const [complete, setComplete] = useState(false);
  return (
    <form
      className="focus-finish"
      onSubmit={(event) => {
        event.preventDefault();
        onConfirm({ ids, skillIds, roleIds, complete });
      }}
    >
      <h3>{text.title}</h3>
      <p>{text.lead}</p>
      <fieldset>
        <legend>{text.materials}</legend>
        {notes.length === 0 ? (
          <p className="meta">{text.none}</p>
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
      <label className="focus-complete">
        <input
          type="checkbox"
          checked={complete}
          onChange={(event) => setComplete(event.target.checked)}
        />
        {text.complete}
      </label>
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
