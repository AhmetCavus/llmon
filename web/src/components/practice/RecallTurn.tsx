import { useEffect, useRef, useState } from "react";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import type { TurnProps } from "./Practice";
import { hasModifier, PracticeSide, PracticeText } from "./PracticeText";

/**
 * Something the learner judges: one side of a card recalls the other, an open question its
 * answers. The card is a button, so Space and Enter reveal it. What is hidden, and the memory
 * line, are on the page only once asked for.
 */
export function RecallTurn({
  front,
  back,
  line = null,
  prompt,
  promptKeys,
  color,
  keys,
  onStore,
  onNext,
}: Omit<TurnProps<unknown>, "entry"> & {
  front: { label: string; text: string };
  back: { label: string; texts: readonly string[] };
  /** A memory line, shown on "Hint" and with the hidden side. */
  line?: string | null;
  /** What the card says while its side is hidden, and the keys for it. */
  prompt: string;
  promptKeys: string;
}) {
  const { copy } = usePreferences();
  const text = copy.practice;
  const [revealed, setRevealed] = useState(false);
  const [hinted, setHinted] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), []);
  const canHint = line !== null && !revealed && !hinted;

  function answer(knew: boolean) {
    onStore(knew);
    onNext(knew);
  }

  keys.current = (event) => {
    const isAnswer = event.key === "ArrowRight" || event.key === "ArrowLeft";
    // A key held down must not answer the next one as well.
    if (isAnswer && revealed && !hasModifier(event) && !event.repeat) {
      event.preventDefault();
      answer(event.key === "ArrowRight");
      return;
    }
    const isOnStage = event.target === event.currentTarget;
    if (isOnStage && (event.key === " " || event.key === "Enter")) {
      event.preventDefault();
      setRevealed(true);
    }
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`practice-card ${revealed ? "is-revealed" : ""} ${color}`}
        onClick={() => setRevealed(true)}
      >
        <PracticeSide label={front.label}>
          <PracticeText>{front.text}</PracticeText>
        </PracticeSide>
        {line && (revealed || hinted) && <span className="scene-line">{line}</span>}
        {revealed ? (
          <span className="practice-answer">
            <PracticeSide label={back.label}>
              {back.texts.map((side, index) => (
                <PracticeText key={index}>{side}</PracticeText>
              ))}
            </PracticeSide>
          </span>
        ) : (
          <span className="practice-prompt">{prompt}</span>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {revealed ? back.texts.join(", ") : hinted && line}
      </span>
      {canHint && (
        <button
          type="button"
          className="btn practice-hint"
          onClick={() => {
            setHinted(true);
            // The button goes away; Space on the card is the next step.
            button.current?.focus();
          }}
        >
          {text.hint}
        </button>
      )}
      <div className="practice-answers" hidden={!revealed}>
        <button type="button" className="btn practice-again" onClick={() => answer(false)}>
          <Icon name="back" size={14} /> {text.again}
        </button>
        <button type="button" className="btn success" onClick={() => answer(true)}>
          {text.knew} <Icon name="next" size={14} />
        </button>
      </div>
      <p className="practice-keys">{revealed ? text.answerKeys : promptKeys}</p>
    </>
  );
}
