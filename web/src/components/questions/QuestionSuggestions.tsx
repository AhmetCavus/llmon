import { SUGGESTION_LIMITS } from "@llmon/shared";
import type { KeyboardEvent } from "react";
import { usePreferences } from "../../lib/preferences";
import type { QuestionSuggestionList, Suggestion } from "../../lib/questionSuggestions";
import { Icon } from "../Icon";
import { JobProgress } from "../learn/JobProgress";
import { useKeyFocus } from "./QuestionEditor";

/** "Suggest questions": the request, and the suggestions the learner accepts one by one. */
export function QuestionSuggestions({ suggestions }: { suggestions: QuestionSuggestionList }) {
  const { copy } = usePreferences();
  const text = copy.questions.suggest;
  const { found, job, isAvailable, isRunning } = suggestions;
  const [panel, focus] = useKeyFocus<HTMLElement>();
  const canStart = isAvailable && !isRunning;

  /** After a suggestion is gone, the next one is at hand, at last the request. */
  function goOn(key: number) {
    const rest = (found ?? []).filter((entry) => entry.key !== key);
    const next = rest.find((entry) => entry.key > key) ?? rest[0];
    focus(next ? `suggestion-${next.key}` : "suggest");
  }

  async function accept(suggestion: Suggestion) {
    if (await suggestions.accept(suggestion)) {
      goOn(suggestion.key);
    }
  }

  /** Enter in the topic asks for questions instead of sending the form around it. */
  function onTopicKey(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canStart) {
        void suggestions.start();
      }
    }
  }

  return (
    <section className="details-panel" aria-label={text.open} ref={panel}>
      <label>
        {text.topic}
        <input
          value={suggestions.topic}
          maxLength={SUGGESTION_LIMITS.topic}
          placeholder={text.topicPlaceholder}
          disabled={!isAvailable}
          onChange={(event) => suggestions.setTopic(event.target.value)}
          onKeyDown={onTopicKey}
        />
      </label>
      <div className="actionsrow">
        <button
          type="button"
          className="btn tertiary"
          data-key="suggest"
          disabled={!canStart}
          onClick={() => void suggestions.start()}
        >
          {text.open}
        </button>
        <small className="hint">{isAvailable ? text.hint : text.unavailable}</small>
      </div>
      {job && job.state !== "done" && (
        <JobProgress job={job} text={text.working} onCancel={() => void suggestions.cancel()} />
      )}
      {suggestions.error && (
        <p className="alert error" role="alert">
          {suggestions.error}
        </p>
      )}
      {found?.length === 0 && (
        <p className="hint" role="status">
          {suggestions.wasEmpty ? text.none : text.done}
        </p>
      )}
      {found && found.length > 0 && (
        <div className="details-suggestions">
          <div role="status">
            <h4>{text.title}</h4>
            <p className="hint">{text.check}</p>
          </div>
          <ul className="question-drafts">
            {found.map((suggestion) => (
              <li key={suggestion.key}>
                <strong>{suggestion.draft.text}</strong>
                <ul>
                  {suggestion.draft.answers.map((answer) => (
                    <li key={answer.text} className={answer.correct ? "is-correct" : "is-false"}>
                      <Icon name={answer.correct ? "check" : "close"} size={14} />
                      <span>
                        {answer.text}{" "}
                        <small>
                          {answer.correct
                            ? copy.questions.fields.correct
                            : copy.questions.fields.wrong}
                        </small>
                      </span>
                    </li>
                  ))}
                </ul>
                {suggestion.error && (
                  <small className="danger" role="alert">
                    {suggestion.error}
                  </small>
                )}
                <div className="actionsrow">
                  <button
                    type="button"
                    className="btn edu-small"
                    data-key={`suggestion-${suggestion.key}`}
                    aria-label={text.acceptQuestion(suggestion.draft.text)}
                    disabled={suggestions.isBusy}
                    onClick={() => void accept(suggestion)}
                  >
                    <Icon name="plus" size={13} /> {text.accept}
                  </button>
                  <button
                    type="button"
                    className="linkbtn"
                    aria-label={text.dismissQuestion(suggestion.draft.text)}
                    disabled={suggestions.isBusy}
                    onClick={() => {
                      suggestions.dismiss(suggestion.key);
                      goOn(suggestion.key);
                    }}
                  >
                    {text.dismiss}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
