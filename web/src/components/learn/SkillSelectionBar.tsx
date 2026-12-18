import { useState } from "react";
import { SKILL_STATUSES, type SkillStatus } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { confirmAction } from "../Dialog";

/**
 * The actions for the skills selected on the Skills page: set their learning status or
 * remove them, in one request each. Shown only while something is selected.
 */
export function SkillSelectionBar({
  ids,
  onClear,
}: {
  ids: readonly string[];
  onClear: () => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, refresh, failure } = useLearning();
  const text = copy.skillProfile.selection;
  const [status, setStatus] = useState<SkillStatus | "">("");
  const [busy, setBusy] = useState(false);

  async function run(
    action: () => Promise<unknown>,
    done: string,
    parts: Parameters<typeof refresh>,
  ) {
    setBusy(true);
    try {
      await action();
      await refresh(...parts);
      notify(done);
      setStatus("");
      onClear();
    } catch (error) {
      notify(failure(error));
    } finally {
      setBusy(false);
    }
  }

  const applyStatus = () => {
    if (!status) {
      return;
    }
    void run(
      () => session.api.setSkillStatus({ ids: [...ids], status }),
      text.updated(ids.length, copy.skillProfile.statuses[status]),
      ["skills", "briefs"],
    );
  };

  const remove = () => {
    if (!confirmAction(text.removeConfirm(ids.length))) {
      return;
    }
    void run(() => session.api.deleteSkills({ ids: [...ids] }), text.removed(ids.length), [
      "skills",
      "briefs",
      "sessions",
      "resources",
      "roles",
      "knowledge",
    ]);
  };

  return (
    <div className="skill-bulk" role="region" aria-label={text.count(ids.length)}>
      <strong aria-live="polite">{text.count(ids.length)}</strong>
      <div className="actionsrow">
        <label className="sr" htmlFor="skill-bulk-status">
          {text.status}
        </label>
        <select
          id="skill-bulk-status"
          className="in edu-small"
          value={status}
          disabled={busy}
          onChange={(event) => setStatus(event.target.value as SkillStatus | "")}
        >
          <option value="">{text.statusPlaceholder}</option>
          {SKILL_STATUSES.map((entry) => (
            <option key={entry} value={entry}>
              {copy.skillProfile.statuses[entry]}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn edu-small"
          onClick={applyStatus}
          disabled={busy || !status}
        >
          {text.apply}
        </button>
        <button
          type="button"
          className="btn destructive edu-small"
          onClick={remove}
          disabled={busy}
        >
          {text.remove}
        </button>
        <button type="button" className="chip edu-small" onClick={onClear} disabled={busy}>
          {text.clear}
        </button>
      </div>
    </div>
  );
}
