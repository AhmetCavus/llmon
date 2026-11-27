import { useState } from "react";
import {
  BRIEF_LIMITS,
  REQUIREMENT_CATEGORIES,
  type Requirement,
  type RequirementCategory,
  type RequirementInput,
} from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";

type Draft = RequirementInput & { key: string };

/** Edit, add and remove a brief's requirements; ids follow the edit on the server. */
export function RequirementsEditor({
  requirements,
  onSave,
  onCancel,
}: {
  requirements: readonly Requirement[];
  onSave: (requirements: RequirementInput[]) => Promise<void>;
  onCancel: () => void;
}) {
  const { copy } = usePreferences();
  const text = copy.review;
  const [rows, setRows] = useState<Draft[]>(() =>
    requirements.map((requirement) => ({
      key: requirement.id,
      id: requirement.id,
      text: requirement.text,
      skill: requirement.skill,
      mandatory: requirement.mandatory,
      category: requirement.category,
    })),
  );
  const [busy, setBusy] = useState(false);
  const update = (key: string, patch: Partial<Draft>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  return (
    <form
      className="form requirements-editor"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        await onSave(rows.filter((row) => row.text.trim()).map(({ key: _key, ...row }) => row));
        setBusy(false);
      }}
    >
      {rows.map((row) => (
        <fieldset key={row.key} className="requirement-row">
          <label>
            {text.requirementText}
            <input
              required
              maxLength={BRIEF_LIMITS.requirementText}
              value={row.text}
              onChange={(event) => update(row.key, { text: event.target.value })}
            />
          </label>
          <label>
            {text.requirementSkill}
            <input
              maxLength={BRIEF_LIMITS.requirementSkill}
              value={row.skill}
              onChange={(event) => update(row.key, { skill: event.target.value })}
            />
          </label>
          <label>
            {text.requirementCategory}
            <select
              value={row.category}
              onChange={(event) =>
                update(row.key, { category: event.target.value as RequirementCategory })
              }
            >
              {REQUIREMENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {text.categories[category]}
                </option>
              ))}
            </select>
          </label>
          <label className="checkrow">
            <input
              type="checkbox"
              checked={row.mandatory}
              onChange={(event) => update(row.key, { mandatory: event.target.checked })}
            />
            {text.requirementMandatory}
          </label>
          <button
            type="button"
            className="icon-btn"
            aria-label={text.removeRequirement}
            title={text.removeRequirement}
            onClick={() => setRows((current) => current.filter((entry) => entry.key !== row.key))}
          >
            <Icon name="close" size={16} />
          </button>
        </fieldset>
      ))}
      <div className="actionsrow">
        <button
          type="button"
          className="chip edu-small"
          disabled={rows.length >= BRIEF_LIMITS.requirements}
          onClick={() =>
            setRows((current) => [
              ...current,
              {
                key: `new-${Date.now()}`,
                text: "",
                skill: "",
                mandatory: true,
                category: "technical",
              },
            ])
          }
        >
          <Icon name="plus" size={13} /> {text.addRequirement}
        </button>
      </div>
      <footer>
        <button type="submit" className="btn primary" disabled={busy}>
          {text.saveRequirements}
        </button>
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>
          {copy.common.cancel}
        </button>
      </footer>
    </form>
  );
}
