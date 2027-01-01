import { QUESTION_LIMITS, type FalseAnswersJob } from "@llmon/shared";
import { useCallback, useRef, useState } from "react";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { newAnswer, questionInput, writtenAnswers, type QuestionRow } from "../../lib/questionRows";
import { useModelJob } from "../../lib/useModelJob";
import { Icon } from "../Icon";
import { JobProgress } from "../learn/JobProgress";

/** What the suggested answers were judged for: a change makes them outdated. */
const subjectOf = (row: QuestionRow) =>
  JSON.stringify([
    row.text.trim(),
    writtenAnswers(row).flatMap((answer) => (answer.correct ? answer.text.trim() : [])),
  ]);

/**
 * "Suggest false answers" for the question being edited. An accepted one becomes an answer like
 * any other; the question is sent only when the learner asks.
 */
export function FalseAnswers({
  row,
  skill,
  onChange,
}: {
  row: QuestionRow;
  skill: string;
  onChange: (patch: Partial<QuestionRow>) => void;
}) {
  const { copy } = usePreferences();
  const { session, model, failure } = useLearning();
  const { api } = session;
  const text = copy.questions.suggest;
  const [found, setFound] = useState<string[] | null>(null);
  const [subject, setSubject] = useState("");
  const [error, setError] = useState("");
  const button = useRef<HTMLButtonElement>(null);

  const onFinished = useCallback((job: FalseAnswersJob) => {
    if (job.state === "done") {
      setFound(job.answers ?? []);
    }
  }, []);
  const poll = useCallback((id: string) => api.falseAnswersJob(id), [api]);
  const cancelJob = useCallback((id: string) => api.cancelFalseAnswersJob(id), [api]);
  const task = useModelJob(poll, cancelJob, onFinished);

  const written = writtenAnswers(row);
  const isAvailable = Boolean(model?.assistant);
  const isReady = row.text.trim() !== "" && written.some((answer) => answer.correct);
  const isFull = written.length >= QUESTION_LIMITS.answers;
  const isCurrent = subject === subjectOf(row);
  const taken = new Set(written.map((answer) => answer.text.trim()));
  const open = isCurrent && !isFull ? found?.filter((answer) => !taken.has(answer)) : undefined;
  const problem = error || (task.error ? failure(task.error) : "");

  async function start() {
    setError("");
    setFound(null);
    setSubject(subjectOf(row));
    const { text: question, answers } = questionInput(row, null);
    try {
      task.follow(await api.suggestFalseAnswers({ skill, text: question, answers }));
    } catch (failed) {
      setError(failure(failed));
    }
  }

  /** Fills an empty false answer first, so accepting leaves no gaps. */
  function accept(answer: string) {
    const empty = row.answers.find((entry) => !entry.correct && !entry.text.trim());
    onChange({
      answers: empty
        ? row.answers.map((entry) => (entry === empty ? { ...entry, text: answer } : entry))
        : [...row.answers, { ...newAnswer(false), text: answer }],
    });
    button.current?.focus();
  }

  const hint = !isAvailable
    ? text.unavailable
    : !isReady
      ? text.falseNeeds
      : isFull
        ? text.falseFull
        : text.falseHint;
  return (
    <div className="details-panel">
      <div className="actionsrow">
        <button
          type="button"
          className="btn tertiary edu-small"
          ref={button}
          disabled={!isAvailable || !isReady || isFull || task.running}
          onClick={() => void start()}
        >
          {text.falseOpen}
        </button>
        <small className="hint">{hint}</small>
      </div>
      {task.job && task.job.state !== "done" && (
        <JobProgress job={task.job} text={text.falseWorking} onCancel={() => void task.cancel()} />
      )}
      {problem && (
        <p className="alert error" role="alert">
          {problem}
        </p>
      )}
      {isCurrent && found?.length === 0 && (
        <p className="hint" role="status">
          {text.falseNone}
        </p>
      )}
      {open && open.length > 0 && (
        <div className="details-suggestions" role="group" aria-label={text.falseTitle}>
          <p className="hint" role="status">
            {text.falseCheck}
          </p>
          <div className="answer-drafts">
            {open.map((answer) => (
              <button
                type="button"
                className="chip"
                key={answer}
                aria-label={text.falseAccept(answer)}
                onClick={() => accept(answer)}
              >
                <Icon name="plus" size={13} /> {answer}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
