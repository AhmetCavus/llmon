import { correctAnswers, isRight, shuffled, type Question } from "@llmon/shared";
import { useEffect, useId, useRef, useState } from "react";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import type { TurnProps } from "../practice/Practice";
import { hasModifier, PracticeText } from "../practice/PracticeText";

/**
 * A question llmon checks. The answers are in another order each time; which are correct is on
 * the page only after the check. The result is stored at the check (`onStore`); going on only
 * shows the next question.
 */
export function ChoiceTurn({
  question,
  color,
  keys,
  onStore,
  onNext,
}: Omit<TurnProps<Question>, "entry"> & { question: Question }) {
  const { copy } = usePreferences();
  const text = copy.questions.quiz;
  const name = useId();
  /** The answers' positions in the question, in the order they are shown. */
  const [order] = useState(() => shuffled(question.answers.map((_, index) => index)));
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const cardElement = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => cardElement.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (checked) {
      nextButton.current?.focus({ preventScroll: true });
      // With many answers the result is far below; the button comes after it.
      result.current?.scrollIntoView({ block: "nearest" });
    }
  }, [checked]);
  const isSeveral = correctAnswers(question).length > 1;
  const knew = isRight(question, picked);

  function pick(index: number) {
    const others = new Set(isSeveral ? picked : []);
    if (isSeveral && picked.has(index)) {
      others.delete(index);
    } else {
      others.add(index);
    }
    setPicked(others);
  }

  function check() {
    if (picked.size > 0 && !checked) {
      setChecked(true);
      onStore(knew);
    }
  }

  keys.current = (event) => {
    const isOnButton = (event.target as HTMLElement).closest("button") !== null;
    if (hasModifier(event) || event.repeat) {
      return;
    }
    const isNext = checked && (event.key === "ArrowRight" || event.key === "Enter");
    // Enter on a button presses that button.
    const isPress = event.key === "Enter" && isOnButton;
    if (isNext && !isPress) {
      event.preventDefault();
      onNext(knew);
    } else if (event.key === "Enter" && !isPress) {
      event.preventDefault();
      check();
    }
    const position = /^[1-9]$/.test(event.key) ? order[Number(event.key) - 1] : undefined;
    if (position !== undefined && !checked) {
      event.preventDefault();
      pick(position);
    }
  };

  return (
    <>
      <div
        ref={cardElement}
        className={`practice-card is-choice ${color}`}
        role="group"
        aria-labelledby={`${name}-question`}
        aria-describedby={isSeveral ? `${name}-several` : undefined}
        tabIndex={-1}
      >
        <span className="practice-side">
          <small>{text.question}</small>
          <span id={`${name}-question`}>
            <PracticeText>{question.text}</PracticeText>
          </span>
          {isSeveral && <small id={`${name}-several`}>{text.several}</small>}
        </span>
        <ul className="quiz-options">
          {order.map((index, position) => {
            const answer = question.answers[index]!;
            const isPicked = picked.has(index);
            const mark = !checked
              ? null
              : answer.correct
                ? { tone: "is-correct", note: isPicked ? text.correct : text.notPicked }
                : isPicked
                  ? { tone: "is-false", note: text.wrongPick }
                  : null;
            return (
              <li key={index}>
                <label className={`quiz-option ${mark?.tone ?? ""}`}>
                  <input
                    type={isSeveral ? "checkbox" : "radio"}
                    name={name}
                    checked={isPicked}
                    disabled={checked}
                    onChange={() => pick(index)}
                  />
                  <span>{answer.text}</span>
                  {mark ? (
                    <small>
                      <Icon name={answer.correct ? "check" : "close"} size={14} /> {mark.note}
                    </small>
                  ) : (
                    position < 9 && !checked && <kbd aria-hidden="true">{position + 1}</kbd>
                  )}
                </label>
              </li>
            );
          })}
        </ul>
        {checked && (
          <div className="practice-answer" ref={result}>
            <strong className={knew ? "quiz-verdict is-right" : "quiz-verdict"} role="status">
              {knew ? text.right : text.notRight}
            </strong>
          </div>
        )}
      </div>
      <div className="practice-answers">
        {checked ? (
          <button
            ref={nextButton}
            type="button"
            className="btn primary"
            onClick={() => onNext(knew)}
          >
            {text.goOn} <Icon name="next" size={14} />
          </button>
        ) : (
          <button
            type="button"
            className="btn primary"
            disabled={picked.size === 0}
            onClick={check}
          >
            {text.check}
          </button>
        )}
      </div>
      <p className="practice-keys">{checked ? text.goOnKeys : text.choiceKeys}</p>
    </>
  );
}
