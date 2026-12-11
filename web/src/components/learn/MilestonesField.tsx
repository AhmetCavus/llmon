import { SKILL_LIMITS, type Milestone } from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";

/** A milestone as the skill dialog edits it; `key` is stable for React, `id` for the server. */
export type MilestoneRow = {
  key: string;
  id?: string;
  text: string;
  done: boolean;
  doneAt: string | null;
};

let next = 0;
export const newMilestoneKey = () => `milestone-${++next}`;

export const milestoneRows = (milestones: readonly Milestone[]): MilestoneRow[] =>
  milestones.map((milestone) => ({ ...milestone, key: milestone.id }));

/** Rows for new milestones, after the existing ones, up to the limit. */
export function withNewMilestones(rows: readonly MilestoneRow[], texts: readonly string[]) {
  const known = new Set(rows.map((row) => row.text.trim().toLowerCase()));
  const added = texts
    .filter((text) => !known.has(text.trim().toLowerCase()))
    .map((text) => ({ key: newMilestoneKey(), text, done: false, doneAt: null }));
  return [...rows, ...added].slice(0, SKILL_LIMITS.milestones);
}

/**
 * The skill's milestones: steps toward its target that the learner ticks, reorders and edits.
 * Ticking one never changes the skill's level; the server keeps each milestone's identity and
 * the date it was done.
 */
export function MilestonesField({
  rows,
  onChange,
}: {
  rows: readonly MilestoneRow[];
  onChange: (rows: MilestoneRow[]) => void;
}) {
  const { copy, locale } = usePreferences();
  const text = copy.skillProfile.dialog;
  const update = (key: string, patch: Partial<MilestoneRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  const move = (index: number, by: -1 | 1) => {
    const target = index + by;
    if (target < 0 || target >= rows.length) {
      return;
    }
    const copyRows = [...rows];
    [copyRows[index], copyRows[target]] = [copyRows[target]!, copyRows[index]!];
    onChange(copyRows);
  };
  const date = (value: string) =>
    new Date(`${value}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short" });

  return (
    <fieldset className="checklist milestones">
      <legend>{text.milestones}</legend>
      <p className="hint">{text.milestonesHint}</p>
      {rows.map((row, index) => (
        <div className="milestone-row" key={row.key}>
          <input
            type="checkbox"
            checked={row.done}
            aria-label={row.text || text.milestones}
            onChange={(event) =>
              update(row.key, {
                done: event.target.checked,
                doneAt: event.target.checked ? row.doneAt : null,
              })
            }
          />
          <input
            className={row.done ? "is-done" : ""}
            required
            maxLength={SKILL_LIMITS.milestoneText}
            value={row.text}
            placeholder={text.milestonePlaceholder}
            aria-label={text.milestones}
            onChange={(event) => update(row.key, { text: event.target.value })}
          />
          {row.done && row.doneAt && (
            <small className="hint">{text.doneOn(date(row.doneAt))}</small>
          )}
          <span className="milestone-tools">
            <button
              type="button"
              className="icon-btn"
              aria-label={text.moveUp}
              title={text.moveUp}
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              <Icon name="up" size={14} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={text.moveDown}
              title={text.moveDown}
              disabled={index === rows.length - 1}
              onClick={() => move(index, 1)}
            >
              <Icon name="down" size={14} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={text.removeMilestone}
              title={text.removeMilestone}
              onClick={() => onChange(rows.filter((entry) => entry.key !== row.key))}
            >
              <Icon name="close" size={14} />
            </button>
          </span>
        </div>
      ))}
      <div className="actionsrow">
        <button
          type="button"
          className="chip edu-small"
          disabled={rows.length >= SKILL_LIMITS.milestones}
          onClick={() =>
            onChange([...rows, { key: newMilestoneKey(), text: "", done: false, doneAt: null }])
          }
        >
          <Icon name="plus" size={13} /> {text.addMilestone}
        </button>
      </div>
    </fieldset>
  );
}
