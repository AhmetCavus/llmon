import { QUESTION_LIMITS } from "@llmon/shared";
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { usePreferences } from "../../lib/preferences";
import {
  newAnswer,
  writtenAnswers,
  type AnswerRow,
  type QuestionRow,
} from "../../lib/questionRows";
import { Icon } from "../Icon";
import { FalseAnswers } from "./FalseAnswers";

/** Moves the focus to a field by its `data-key`, once it is on the page. */
export function useKeyFocus<T extends HTMLElement>(): [RefObject<T>, (key: string) => void] {
  const root = useRef<T>(null);
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    if (key) {
      root.current?.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus();
      setKey(null);
    }
  }, [key]);
  return [root, setKey];
}

/** A question and its answers. Enter goes from the question to its answers and on to the next. */
export function QuestionEditor({
  row,
  skill,
  onChange,
  onFocus,
  isShort = false,
}: {
  row: QuestionRow;
  /** The name of its skill, which a request for false answers names; empty without one. */
  skill: string;
  onChange: (patch: Partial<QuestionRow>) => void;
  /** Moves the focus to an answer, or to `after`, what follows the question. */
  onFocus: (key: string) => void;
  /** Shows only the question until it has a text. */
  isShort?: boolean;
}) {
  const { copy } = usePreferences();
  const text = copy.questions.fields;
  const { answers } = row;
  const isFolded = isShort && !row.text.trim() && writtenAnswers(row).length === 0;
  const canAdd = answers.length < QUESTION_LIMITS.answers;

  const changeAnswer = (key: string, patch: Partial<AnswerRow>) =>
    onChange({
      answers: answers.map((answer) => (answer.key === key ? { ...answer, ...patch } : answer)),
    });

  function addAnswer() {
    const answer = newAnswer(answers.length === 0);
    onChange({ answers: [...answers, answer] });
    onFocus(answer.key);
  }

  function removeAnswer(index: number) {
    const left = answers.filter((_, position) => position !== index);
    onChange({ answers: left });
    onFocus((left[index] ?? left[index - 1])?.key ?? row.key);
  }

  /** Runs `go` on Enter; Shift+Enter keeps its meaning, a new line in the question. */
  const onEnter = (go: () => void) => (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      go();
    }
  };

  /** From the last answer: a new one, or what follows if it is empty. */
  function goOn(index: number) {
    const following = index + 1 < answers.length ? answers[index + 1] : undefined;
    if (following) {
      onFocus(following.key);
    } else if (canAdd && answers[index]?.text.trim()) {
      addAnswer();
    } else {
      onFocus("after");
    }
  }

  return (
    <div className="question-editor">
      <label>
        {text.question}
        <textarea
          rows={2}
          data-key={row.key}
          value={row.text}
          placeholder={text.placeholder}
          onChange={(event) => onChange({ text: event.target.value })}
          onKeyDown={onEnter(() => {
            if (!isFolded) {
              (answers.length > 0 ? () => goOn(-1) : addAnswer)();
            }
          })}
        />
      </label>
      {!isFolded && (
        <div className="question-answers" role="group" aria-label={text.answers}>
          <span className="field-name">{text.answers}</span>
          {answers.map((answer, index) => (
            <div className="answer-row" key={answer.key}>
              <input
                data-key={answer.key}
                value={answer.text}
                aria-label={text.answer(index + 1)}
                placeholder={text.answer(index + 1)}
                onChange={(event) => changeAnswer(answer.key, { text: event.target.value })}
                onKeyDown={onEnter(() => goOn(index))}
              />
              <div className="answer-mark" role="group" aria-label={text.markOf(index + 1)}>
                {[true, false].map((correct) => (
                  <button
                    type="button"
                    key={String(correct)}
                    className={correct ? "is-correct" : "is-false"}
                    aria-pressed={answer.correct === correct}
                    onClick={() => changeAnswer(answer.key, { correct })}
                  >
                    <Icon name={correct ? "check" : "close"} size={13} />
                    {correct ? text.correct : text.wrong}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label={text.removeAnswer(index + 1)}
                title={text.removeAnswer(index + 1)}
                onClick={() => removeAnswer(index)}
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          ))}
          <div className="actionsrow">
            <button type="button" className="chip" disabled={!canAdd} onClick={addAnswer}>
              <Icon name="plus" size={13} /> {text.addAnswer}
            </button>
          </div>
          <FalseAnswers key={row.key} row={row} skill={skill} onChange={onChange} />
        </div>
      )}
    </div>
  );
}
