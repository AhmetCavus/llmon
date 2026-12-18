import type { KnowledgeJob, KnowledgeSuggestion, SkillLevel } from "@llmon/shared";
import { useCallback, useState } from "react";
import type { KnowledgeLinkRows } from "../../lib/knowledgeLinks";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { useModelJob } from "../../lib/useModelJob";
import { JobProgress } from "../learn/JobProgress";

/**
 * "Suggest knowledge" in the skill dialog: the model names items that belong to the skill.
 * Each is added to the dialog only when the learner accepts it, and stored with Save.
 */
export function KnowledgeSuggestions({
  skill,
  links,
}: {
  skill: { name: string; aliases: string[]; level: SkillLevel; target: SkillLevel };
  links: KnowledgeLinkRows;
}) {
  const { copy } = usePreferences();
  const { session, model, failure } = useLearning();
  const text = copy.knowledge.field;
  const [found, setFound] = useState<KnowledgeSuggestion[] | null>(null);
  const [accepted, setAccepted] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState("");

  const onFinished = useCallback((job: KnowledgeJob) => {
    if (job.state === "done" && job.suggestions) {
      setFound(job.suggestions);
      setAccepted(new Set());
    }
  }, []);
  const poll = useCallback((id: string) => session.api.knowledgeJob(id), [session.api]);
  const cancelJob = useCallback((id: string) => session.api.cancelKnowledgeJob(id), [session.api]);
  const task = useModelJob(poll, cancelJob, onFinished);

  async function start() {
    setError("");
    if (!skill.name.trim()) {
      setError(text.needsName);
      return;
    }
    setFound(null);
    try {
      const linked = links.rows.map((row) => row.name);
      task.follow(await session.api.suggestKnowledge({ ...skill, linked }));
    } catch (failed) {
      setError(failure(failed));
    }
  }

  const available = Boolean(model?.available);
  return (
    <section className="details-panel" aria-label={text.suggest}>
      <div className="actionsrow">
        <button
          type="button"
          className="btn"
          disabled={!available || task.running}
          onClick={() => void start()}
        >
          {text.suggest}
        </button>
        <small className="hint">{available ? text.suggestHint : text.unavailable}</small>
      </div>
      {task.job && task.job.state !== "done" && (
        <JobProgress job={task.job} text={text.suggesting} onCancel={() => void task.cancel()} />
      )}
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      {found && (
        <div className="details-suggestions">
          <div className="part">
            <h3>{text.suggestionsTitle}</h3>
            <span className="edu-tag review">{copy.skillProfile.dialog.suggested}</span>
          </div>
          {found.length === 0 && <p className="hint">{text.noSuggestions}</p>}
          {found.map((entry) => (
            <div className="details-row" key={entry.name}>
              <div>
                <strong>{entry.name}</strong>{" "}
                <small className="hint">
                  {[copy.knowledge.kinds[entry.kind], entry.itemId && text.existing]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </div>
              <button
                type="button"
                className="chip edu-small"
                disabled={accepted.has(entry.name)}
                onClick={() => {
                  links.add(entry.name, entry.kind);
                  setAccepted((before) => new Set([...before, entry.name]));
                }}
              >
                {accepted.has(entry.name) ? text.accepted : text.accept}
              </button>
            </div>
          ))}
          <button type="button" className="linkbtn" onClick={() => setFound(null)}>
            {text.dismiss}
          </button>
        </div>
      )}
    </section>
  );
}
