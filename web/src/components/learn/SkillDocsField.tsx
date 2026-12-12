import { useId, useState } from "react";
import { DOC_LIMITS } from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import type { SkillDocs } from "../../lib/skillDocs";
import { Icon } from "../Icon";

/**
 * The skill's documentation in the skill dialog: entries with a label and pasted text or
 * Markdown. Long texts stay folded until opened. Too long a text is refused with a message
 * and never cut, so a paste does not lose its end unnoticed.
 */
export function SkillDocsField({ docs }: { docs: SkillDocs }) {
  const { copy, locale } = usePreferences();
  const text = copy.skillProfile.docs;
  const base = useId();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const number = (value: number) => value.toLocaleString(locale);
  const toggle = (key: string) =>
    setOpen((current) => {
      const changed = new Set(current);
      if (!changed.delete(key)) {
        changed.add(key);
      }
      return changed;
    });

  return (
    <fieldset className="checklist milestones skill-docs">
      <legend>{text.title}</legend>
      <p className="hint">{text.hint}</p>
      {docs.state === "loading" && <p className="hint">{text.loading}</p>}
      {docs.state === "failed" && (
        <p className="alert error" role="alert">
          {text.loadFailed}{" "}
          <button type="button" className="linkbtn" onClick={docs.retry}>
            {text.retry}
          </button>
        </p>
      )}
      {docs.rows.map((row) => {
        const isOpen = !row.stored || Boolean(row.error) || open.has(row.key);
        const id = `${base}-${row.key}`;
        const isTooLong = row.text.length > DOC_LIMITS.text;
        return (
          <div className="skill-doc" key={row.key}>
            <div className="skill-doc-head">
              {row.stored ? (
                <button
                  type="button"
                  className="skill-doc-toggle"
                  aria-expanded={isOpen}
                  aria-controls={id}
                  onClick={() => toggle(row.key)}
                >
                  <Icon name={isOpen ? "up" : "down"} size={14} />
                  <strong>{row.label || text.label}</strong>
                </button>
              ) : (
                <strong>{row.label || text.newEntry}</strong>
              )}
              <small className={isTooLong ? "hint is-over" : "hint"}>
                {text.length(number(row.text.length), number(DOC_LIMITS.text))}
              </small>
              <button
                type="button"
                className="icon-btn"
                aria-label={text.remove(row.label || text.newEntry)}
                title={text.remove(row.label || text.newEntry)}
                onClick={() => docs.remove(row)}
              >
                <Icon name="close" size={14} />
              </button>
            </div>
            {isOpen && (
              <div className="skill-doc-fields" id={id}>
                <label>
                  {text.label}
                  <input
                    maxLength={DOC_LIMITS.label}
                    value={row.label}
                    placeholder={text.labelPlaceholder}
                    onChange={(event) => docs.update(row.key, { label: event.target.value })}
                  />
                </label>
                <label>
                  {text.text}
                  <textarea
                    rows={8}
                    value={row.text}
                    placeholder={text.textPlaceholder}
                    onChange={(event) => docs.update(row.key, { text: event.target.value })}
                  />
                </label>
              </div>
            )}
            {row.error && (
              <p className="alert error" role="alert">
                {row.error}
              </p>
            )}
          </div>
        );
      })}
      <div className="actionsrow">
        <button
          type="button"
          className="chip edu-small"
          disabled={docs.state !== "ready" || docs.rows.length >= DOC_LIMITS.perSkill}
          onClick={docs.add}
        >
          <Icon name="plus" size={13} /> {text.add}
        </button>
      </div>
    </fieldset>
  );
}
