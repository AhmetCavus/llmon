import { useCallback, useState } from "react";
import type { SkillDetails, SkillDetailsJob, SkillLevel } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { useModelJob } from "../../lib/useModelJob";
import { JobProgress } from "./JobProgress";

export type DetailPart = keyof SkillDetails;

/**
 * "Suggest details" in the skill dialog: the model suggests an outcome, other names,
 * milestones and a certification. Each part is shown next to what the dialog holds now and
 * applied to the form only when the learner accepts it; Save stores it like any edit.
 */
export function SkillDetailsPanel({
  skill,
  outline,
  current,
  canAddCertification,
  onAccept,
}: {
  skill: { name: string; aliases: string[]; level: SkillLevel; target: SkillLevel };
  /** Labels and headings of the documentation in the dialog, saved or not. */
  outline: () => string;
  /** What the dialog holds now, per part, as text. */
  current: Record<DetailPart, string>;
  /** Whether the goal has room for another certification. */
  canAddCertification: boolean;
  onAccept: (part: DetailPart, details: SkillDetails) => void;
}) {
  const { copy } = usePreferences();
  const { session, model, failure } = useLearning();
  const text = copy.skillProfile.dialog;
  const [details, setDetails] = useState<SkillDetails | null>(null);
  const [accepted, setAccepted] = useState<ReadonlySet<DetailPart>>(new Set());
  const [error, setError] = useState("");

  const onFinished = useCallback((job: SkillDetailsJob) => {
    if (job.state === "done" && job.details) {
      setDetails(job.details);
      setAccepted(new Set());
    }
  }, []);
  const poll = useCallback((id: string) => session.api.skillDetailsJob(id), [session.api]);
  const cancelJob = useCallback(
    (id: string) => session.api.cancelSkillDetailsJob(id),
    [session.api],
  );
  const task = useModelJob(poll, cancelJob, onFinished);

  async function start() {
    setError("");
    if (!skill.name.trim()) {
      setError(text.needsName);
      return;
    }
    setDetails(null);
    try {
      task.follow(await session.api.skillDetails({ ...skill, outline: outline() }));
    } catch (failed) {
      setError(failure(failed));
    }
  }

  const available = Boolean(model?.available);
  const shown = (part: DetailPart, value: SkillDetails) =>
    part === "aliases" || part === "milestones"
      ? value[part].join(part === "aliases" ? ", " : " · ")
      : value[part];
  const isOffered = (part: DetailPart) =>
    part !== "certification" || canAddCertification || accepted.has(part);
  const parts = details
    ? (["outcome", "aliases", "milestones", "certification"] as const).filter(
        (part) => shown(part, details).trim() !== "" && isOffered(part),
      )
    : [];

  return (
    <section className="details-panel" aria-label={text.suggestDetails}>
      <div className="actionsrow">
        <button
          type="button"
          className="btn"
          disabled={!available || task.running}
          onClick={() => void start()}
        >
          {text.suggestDetails}
        </button>
        <small className="hint">{available ? text.suggestHint : text.unavailable}</small>
      </div>
      {task.job && task.job.state !== "done" && (
        <JobProgress
          job={task.job}
          text={copy.model.suggestingDetails}
          onCancel={() => void task.cancel()}
        />
      )}
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      {details && (
        <div className="details-suggestions">
          <div className="part">
            <h3>{text.suggestionsTitle}</h3>
            <span className="edu-tag review">{text.suggested}</span>
          </div>
          {parts.length === 0 && <p className="hint">{text.noSuggestions}</p>}
          {parts.map((part) => (
            <div className="details-row" key={part}>
              <div>
                <strong>{text.detailParts[part]}</strong>
                <p>{shown(part, details)}</p>
                <small className="hint">
                  {text.current} {current[part] || text.none}
                </small>
              </div>
              <button
                type="button"
                className="chip edu-small"
                disabled={accepted.has(part)}
                onClick={() => {
                  onAccept(part, details);
                  setAccepted((before) => new Set([...before, part]));
                }}
              >
                {accepted.has(part) ? text.accepted : text.accept}
              </button>
            </div>
          ))}
          <button type="button" className="linkbtn" onClick={() => setDetails(null)}>
            {text.dismiss}
          </button>
        </div>
      )}
    </section>
  );
}
