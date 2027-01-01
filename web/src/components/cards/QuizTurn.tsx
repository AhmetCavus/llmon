import {
  correctAnswers,
  isRight,
  shuffled,
  type Card,
  type CardQuestion,
  type CardSide,
} from "@llmon/shared";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";

/** What the current turn does with a key pressed on the quiz. */
export type TurnKeys = { current: ((event: KeyboardEvent) => void) | null };

/** Longer texts get a smaller size, so they fit the card. */
const LONG_TEXT = 90;

const Text = ({ children }: { children: string }) => (
  <span className={children.length > LONG_TEXT ? "quiz-text is-long" : "quiz-text"}>
    {children}
  </span>
);

const hasModifier = (event: KeyboardEvent) =>
  event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;

const Hint = ({ onShow }: { onShow: () => void }) => {
  const { copy } = usePreferences();
  return (
    <button type="button" className="btn quiz-hint" onClick={onShow}>
      {copy.cards.quiz.hint}
    </button>
  );
};

/**
 * A card the learner judges: one side recalls the other, or an open question its answers. The
 * card is a button, so Space and Enter reveal it. What is hidden, and the memory line, are on
 * the page only once asked for.
 */
export function RecallTurn({
  card,
  hidden,
  question,
  color,
  keys,
  onAnswer,
}: {
  card: Card;
  hidden: CardSide;
  question: CardQuestion | null;
  /** The class of the card's colour. */
  color: string;
  keys: TurnKeys;
  onAnswer: (knew: boolean) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.cards.quiz;
  const [revealed, setRevealed] = useState(false);
  const [hinted, setHinted] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  const shown: CardSide = hidden === "term" ? "description" : "term";
  const canHint = card.scene !== null && !revealed && !hinted;

  keys.current = (event) => {
    const isAnswer = event.key === "ArrowRight" || event.key === "ArrowLeft";
    // A key held down must not answer the next card as well.
    if (isAnswer && revealed && !hasModifier(event) && !event.repeat) {
      event.preventDefault();
      onAnswer(event.key === "ArrowRight");
      return;
    }
    const isOnStage = event.target === event.currentTarget;
    if (isOnStage && (event.key === " " || event.key === "Enter")) {
      event.preventDefault();
      setRevealed(true);
    }
  };

  const side = (label: string, content: ReactNode) => (
    <span className="quiz-side">
      <small>{label}</small>
      {content}
    </span>
  );
  const cardSide = (which: CardSide) => side(copy.cards.fields[which], <Text>{card[which]}</Text>);
  const answers = question ? correctAnswers(question).map((answer) => answer.text) : [];

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`quiz-card ${revealed ? "is-revealed" : ""} ${color}`}
        onClick={() => setRevealed(true)}
      >
        {question ? side(text.question, <Text>{question.text}</Text>) : cardSide(shown)}
        {card.scene && (revealed || hinted) && (
          <span className="scene-line">{card.scene.line}</span>
        )}
        {!revealed ? (
          <span className="quiz-prompt">{question ? text.revealAnswer : text.reveal[hidden]}</span>
        ) : question ? (
          <span className="quiz-answer">
            {side(
              text.answer(answers.length),
              answers.map((answer, index) => <Text key={index}>{answer}</Text>),
            )}
            <Explanation card={card} />
          </span>
        ) : (
          <span className="quiz-answer">{cardSide(hidden)}</span>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {revealed ? (question ? answers.join(", ") : card[hidden]) : hinted && card.scene?.line}
      </span>
      {canHint && (
        <Hint
          onShow={() => {
            setHinted(true);
            // The button goes away; Space on the card is the next step.
            button.current?.focus();
          }}
        />
      )}
      <div className="quiz-answers" hidden={!revealed}>
        <button type="button" className="btn quiz-again" onClick={() => onAnswer(false)}>
          <Icon name="back" size={14} /> {text.again}
        </button>
        <button type="button" className="btn success" onClick={() => onAnswer(true)}>
          {text.knew} <Icon name="next" size={14} />
        </button>
      </div>
      <p className="quiz-keys">
        {revealed ? text.answerKeys : question ? text.revealAnswerKeys : text.revealKeys}
      </p>
    </>
  );
}

/** Key and description, shown once a question is answered. */
const Explanation = ({ card }: { card: Card }) => (
  <span className="quiz-explanation">
    <strong>{card.term}</strong>
    <span>{card.description}</span>
  </span>
);

/**
 * A question llmon checks. The answers are in another order each time; which are correct, the
 * key and the description are on the page only after the check. The result is stored at the
 * check (`onChecked`); going on only shows the next card.
 */
export function ChoiceTurn({
  card,
  question,
  color,
  keys,
  onChecked,
  onNext,
}: {
  card: Card;
  question: CardQuestion;
  color: string;
  keys: TurnKeys;
  onChecked: (knew: boolean) => void;
  onNext: (knew: boolean) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.cards.quiz;
  const name = useId();
  /** The answers' positions in the question, in the order they are shown. */
  const [order] = useState(() => shuffled(question.answers.map((_, index) => index)));
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const [hinted, setHinted] = useState(false);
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
      onChecked(knew);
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
        className={`quiz-card is-choice ${color}`}
        role="group"
        aria-labelledby={`${name}-question`}
        aria-describedby={isSeveral ? `${name}-several` : undefined}
        tabIndex={-1}
      >
        <span className="quiz-side">
          <small>{text.question}</small>
          <span id={`${name}-question`}>
            <Text>{question.text}</Text>
          </span>
          {isSeveral && <small id={`${name}-several`}>{text.several}</small>}
        </span>
        {card.scene && (checked || hinted) && (
          <span className="scene-line" role="status">
            {card.scene.line}
          </span>
        )}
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
          <div className="quiz-answer" ref={result}>
            <strong className={knew ? "quiz-verdict is-right" : "quiz-verdict"} role="status">
              {knew ? text.right : text.notRight}
            </strong>
            <Explanation card={card} />
          </div>
        )}
      </div>
      <div className="quiz-answers">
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
          <>
            {card.scene && !hinted && (
              <button type="button" className="btn quiz-again" onClick={() => setHinted(true)}>
                {text.hint}
              </button>
            )}
            <button
              type="button"
              className="btn primary"
              disabled={picked.size === 0}
              onClick={check}
            >
              {text.check}
            </button>
          </>
        )}
      </div>
      <p className="quiz-keys">{checked ? text.goOnKeys : text.choiceKeys}</p>
    </>
  );
}
