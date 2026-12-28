import type { CardSave, SceneJob } from "@llmon/shared";
import { useCallback, useState } from "react";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { useModelJob } from "../../lib/useModelJob";
import { JobProgress } from "../learn/JobProgress";
import { checkCard } from "./CardFields";

/**
 * The memory line of a card: written by the learner, or one of the assistant's ideas, which
 * they can reword. The card is sent only when they ask for ideas; the hint says so.
 */
export function SceneField({
  card,
  value,
  problem,
  onChange,
}: {
  card: Pick<CardSave, "term" | "description" | "skillId">;
  value: string;
  problem?: string;
  onChange: (line: string) => void;
}) {
  const { copy } = usePreferences();
  const { session, failure } = useLearning();
  const text = copy.cards.scene;
  const [ideas, setIdeas] = useState<string[] | null>(null);
  const [error, setError] = useState("");

  const onFinished = useCallback((job: SceneJob) => {
    if (job.state === "done") {
      setIdeas(job.ideas ?? []);
    }
  }, []);
  const poll = useCallback((id: string) => session.api.sceneJob(id), [session.api]);
  const cancelJob = useCallback((id: string) => session.api.cancelSceneJob(id), [session.api]);
  const task = useModelJob(poll, cancelJob, onFinished);
  const problemText = error || (task.error ? failure(task.error) : "");

  async function start() {
    setIdeas(null);
    const isIncomplete = Object.keys(checkCard(copy, card)).length > 0;
    if (isIncomplete) {
      setError(text.needsCard);
      return;
    }
    setError("");
    const { term, description, skillId } = card;
    try {
      task.follow(await session.api.suggestScenes({ term, description, skillId }));
    } catch (failed) {
      setError(failure(failed));
    }
  }

  return (
    <section className="scene-field" aria-label={text.title}>
      <label>
        {text.title}
        <input
          value={value}
          placeholder={text.placeholder}
          aria-invalid={Boolean(problem) || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
        {problem && <small className="danger">{problem}</small>}
      </label>
      <div className="actionsrow">
        <button
          type="button"
          className="btn tertiary"
          disabled={task.running}
          onClick={() => void start()}
        >
          {text.suggest}
        </button>
        <small className="hint">{text.suggestHint}</small>
      </div>
      {task.job && task.job.state !== "done" && (
        <JobProgress job={task.job} text={text.suggesting} onCancel={() => void task.cancel()} />
      )}
      {problemText && (
        <p className="alert error" role="alert">
          {problemText}
        </p>
      )}
      {ideas && (
        <div role="status">
          <p className="hint">{ideas.length > 0 ? text.check : text.none}</p>
          <ul className="scene-ideas">
            {ideas.map((idea) => (
              <li key={idea}>
                <button
                  type="button"
                  className="chip"
                  aria-pressed={value === idea}
                  onClick={() => onChange(idea)}
                >
                  {idea}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
