import { SKILL_LIMITS } from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";

/**
 * The certifications of a skill's strategic goal, in the order the learner plans to take them.
 * An empty list shows one empty row; empty rows are not stored.
 */
export function CertificationsField({
  names,
  onChange,
}: {
  names: readonly string[];
  onChange: (names: string[]) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.skillProfile.dialog;
  const rows = names.length > 0 ? names : [""];
  return (
    <div className="certifications" role="group" aria-label={text.certification}>
      <span className="field-name">{text.certification}</span>
      {rows.map((name, index) => (
        <div className="certification-row" key={index}>
          <input
            maxLength={SKILL_LIMITS.certification}
            value={name}
            placeholder={text.certificationPlaceholder}
            aria-label={`${text.certification} ${index + 1}`}
            onChange={(event) =>
              onChange(rows.map((entry, at) => (at === index ? event.target.value : entry)))
            }
          />
          {names.length > 0 && (
            <button
              type="button"
              className="icon-btn"
              aria-label={`${text.removeCertification} ${index + 1}`}
              title={text.removeCertification}
              onClick={() => onChange(rows.filter((_, at) => at !== index))}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
      ))}
      <div className="actionsrow">
        <button
          type="button"
          className="chip edu-small"
          disabled={rows.length >= SKILL_LIMITS.certifications}
          onClick={() => onChange([...rows, ""])}
        >
          <Icon name="plus" size={13} /> {text.addCertification}
        </button>
      </div>
      <small className="hint">{text.certificationHint}</small>
    </div>
  );
}
