import { httpsUrl, PLAN_LIMITS, SKILL_LIMITS, type Certification } from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";

const EMPTY: Certification = { name: "", url: "" };

/**
 * The certifications of a skill's strategic goal, in the order the learner plans to take them,
 * each with an optional link. An empty list shows one empty row; empty rows are not stored.
 */
export function CertificationsField({
  certifications,
  onChange,
}: {
  certifications: readonly Certification[];
  onChange: (certifications: Certification[]) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.skillProfile.dialog;
  const rows = certifications.length > 0 ? certifications : [EMPTY];
  const change = (index: number, part: Partial<Certification>) =>
    onChange(rows.map((entry, at) => (at === index ? { ...entry, ...part } : entry)));
  return (
    <div className="certifications" role="group" aria-label={text.certification}>
      <span className="field-name">{text.certification}</span>
      {rows.map(({ name, url }, index) => {
        const link = httpsUrl(url);
        const isWrongLink = url.trim() !== "" && !link;
        return (
          <div className="certification-row" key={index}>
            <input
              maxLength={SKILL_LIMITS.certification}
              required={url.trim() !== ""}
              value={name}
              placeholder={text.certificationPlaceholder}
              aria-label={`${text.certification} ${index + 1}`}
              onChange={(event) => change(index, { name: event.target.value })}
            />
            {certifications.length > 0 && (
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
            <input
              className="certification-link"
              // The wizard reports this field like any other invalid one.
              ref={(input) => input?.setCustomValidity(isWrongLink ? text.invalidLink : "")}
              inputMode="url"
              maxLength={PLAN_LIMITS.url}
              value={url}
              placeholder={text.certificationLinkPlaceholder}
              aria-label={`${text.certificationLink} ${index + 1}`}
              onChange={(event) => change(index, { url: event.target.value })}
            />
            {link && (
              <a
                className="icon-btn"
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${text.openCertification} ${index + 1}`}
                title={text.openCertification}
              >
                <Icon name="external" size={14} />
              </a>
            )}
          </div>
        );
      })}
      <div className="actionsrow">
        <button
          type="button"
          className="chip edu-small"
          disabled={rows.length >= SKILL_LIMITS.certifications}
          onClick={() => onChange([...rows, EMPTY])}
        >
          <Icon name="plus" size={13} /> {text.addCertification}
        </button>
      </div>
      <small className="hint">{text.certificationHint}</small>
    </div>
  );
}
