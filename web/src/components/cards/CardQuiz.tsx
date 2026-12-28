import {
  answerRound,
  cardColor,
  isDue,
  QUIZ_HIDES,
  startRound,
  type Card,
  type CardSide,
  type QuizHide,
  type QuizRound,
  type SkillColor,
} from "@llmon/shared";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import { goalClass } from "../learn/GoalTag";

export type QuizDeck = { id: string; name: string; cards: readonly Card[] };

/** Longer texts get a smaller size, so they fit the card. */
const LONG_TEXT = 90;

/**
 * The quiz: choose the cards and the side to hide, then recall one card at a time in the
 * middle of the screen, and see the result. A missed card comes back in the same round.
 * Every answer is stored when it is given (`onAnswer`); leaving loses only the round.
 */
export function CardQuiz({
  decks,
  onAnswer,
  onColor,
  onExit,
}: {
  decks: readonly QuizDeck[];
  onAnswer: (id: string, knew: boolean) => Promise<void>;
  /** The colour of the card on screen for the stage behind it; null without one. */
  onColor: (color: SkillColor | null) => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  const { skills, failure } = useLearning();
  const text = copy.cards.quiz;
  const [hide, setHide] = useState<QuizHide>("description");
  const [round, setRound] = useState<QuizRound<Card> | null>(null);
  const [error, setError] = useState("");

  const shownCard = round?.queue[0]?.card;
  const color = shownCard ? cardColor(shownCard, skills) : null;
  const latestOnColor = useRef(onColor);
  latestOnColor.current = onColor;
  useEffect(() => {
    latestOnColor.current(color);
    return () => latestOnColor.current(null);
  }, [color]);

  function start(cards: readonly Card[]) {
    setError("");
    setRound(startRound(cards, hide));
  }

  function answer(knew: boolean) {
    const card = round?.queue[0]?.card;
    if (!round || !card) {
      return;
    }
    setRound(answerRound(round, knew));
    onAnswer(card.id, knew).catch((failed: unknown) =>
      setError(text.notStored(card.term, failure(failed))),
    );
  }

  const problem = error && (
    <p className="alert error" role="alert">
      {error}
    </p>
  );
  if (!round) {
    return <QuizSetup decks={decks} hide={hide} onHide={setHide} onStart={start} onExit={onExit} />;
  }
  if (round.queue.length > 0) {
    return (
      <>
        {problem}
        <QuizCards round={round} color={color} onAnswer={answer} onExit={onExit} />
      </>
    );
  }
  return (
    <>
      {problem}
      <QuizResult
        round={round}
        onRepeat={() => start(round.missed.map(({ card }) => card))}
        onAgain={() => setRound(null)}
        onExit={onExit}
      />
    </>
  );
}

function QuizSetup({
  decks,
  hide,
  onHide,
  onStart,
  onExit,
}: {
  decks: readonly QuizDeck[];
  hide: QuizHide;
  onHide: (hide: QuizHide) => void;
  onStart: (cards: readonly Card[]) => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  const { today } = useLearning();
  const text = copy.cards.quiz;
  const [deckId, setDeckId] = useState(
    () => (decks.find((deck) => deck.cards.length > 0) ?? decks[0])?.id,
  );
  const [wanted, setWanted] = useState<"due" | "all" | null>(null);
  const deck = decks.find((entry) => entry.id === deckId);
  const all = deck?.cards ?? [];
  const due = all.filter((card) => isDue(card, today));
  /** Due cards unless there are none or the learner wants all. */
  const which = due.length === 0 ? "all" : (wanted ?? "due");
  const cards = which === "due" ? due : all;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="quiz-stage">
      <section className="quiz-panel" aria-labelledby="quiz-title">
        <h3 id="quiz-title" ref={heading} tabIndex={-1}>
          {text.title}
        </h3>
        {decks.length > 1 && (
          <Choice
            label={text.deck}
            chosen={deckId}
            onPick={setDeckId}
            options={decks.map(({ id, name, cards: inDeck }) => ({
              id,
              name: text.withCount(name, inDeck.length),
              disabled: inDeck.length === 0,
            }))}
          />
        )}
        <Choice
          label={text.which}
          chosen={which}
          onPick={setWanted}
          options={[
            { id: "due", name: text.withCount(text.due, due.length), disabled: due.length === 0 },
            { id: "all", name: text.withCount(text.all, all.length) },
          ]}
        />
        <Choice
          label={text.hide}
          chosen={hide}
          onPick={onHide}
          options={QUIZ_HIDES.map((id) => ({ id, name: text.hides[id] }))}
        />
        <p className="hint">{which === "due" ? text.dueHint : text.allHint}</p>
        <div className="actionsrow">
          <button
            type="button"
            className="btn primary"
            disabled={cards.length === 0}
            onClick={() => onStart(cards)}
          >
            <Icon name="play" size={14} /> {text.start(cards.length)}
          </button>
          <button type="button" className="btn" onClick={onExit}>
            {copy.common.cancel}
          </button>
        </div>
      </section>
    </div>
  );
}

function Choice<T extends string>({
  label,
  options,
  chosen,
  onPick,
}: {
  label: string;
  options: readonly { id: T; name: string; disabled?: boolean }[];
  chosen: T | undefined;
  onPick: (id: T) => void;
}) {
  return (
    <div className="quiz-choice" role="group" aria-label={label}>
      <span className="field-name">{label}</span>
      <div className="chip-row">
        {options.map((option) => (
          <button
            type="button"
            key={option.id}
            className="chip"
            aria-pressed={chosen === option.id}
            disabled={option.disabled}
            onClick={() => onPick(option.id)}
          >
            {option.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * One card at a time. The card is a button, so Space and Enter reveal it; the arrow keys
 * answer while the quiz has the focus. The hidden side is on the page only once revealed.
 */
function QuizCards({
  round,
  color,
  onAnswer,
  onExit,
}: {
  round: QuizRound<Card>;
  color: SkillColor | null;
  onAnswer: (knew: boolean) => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  const text = copy.cards.quiz;
  /** Counts the cards shown, so the same card shown twice starts hidden again. */
  const [turn, setTurn] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [hinted, setHinted] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus({ preventScroll: true }), [turn]);
  const { card, hidden } = round.queue[0]!;
  const shown: CardSide = hidden === "term" ? "description" : "term";
  const known = round.total - round.queue.length;
  const canHint = card.scene !== null && !revealed && !hinted;

  function answer(knew: boolean) {
    setRevealed(false);
    setHinted(false);
    setTurn(turn + 1);
    onAnswer(knew);
  }

  function onKeyDown(event: KeyboardEvent) {
    const hasModifier = event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
    const isAnswer = event.key === "ArrowRight" || event.key === "ArrowLeft";
    // A key held down must not answer the next card as well.
    if (isAnswer && revealed && !hasModifier && !event.repeat) {
      event.preventDefault();
      answer(event.key === "ArrowRight");
      return;
    }
    const isOnStage = event.target === event.currentTarget;
    if (isOnStage && (event.key === " " || event.key === "Enter")) {
      event.preventDefault();
      setRevealed(true);
    }
  }

  const side = (which: CardSide) => (
    <span className="quiz-side">
      <small>{copy.cards.fields[which]}</small>
      <span className={card[which].length > LONG_TEXT ? "quiz-text is-long" : "quiz-text"}>
        {card[which]}
      </span>
    </span>
  );

  return (
    <section className="quiz-stage" aria-label={text.title} tabIndex={-1} onKeyDown={onKeyDown}>
      <div className="quiz-progress">
        <span role="status">{text.progress(known, round.total)}</span>
        <span className="quiz-bar" aria-hidden="true">
          <span style={{ width: `${(known / round.total) * 100}%` }} />
        </span>
        <button type="button" className="btn edu-small" onClick={onExit}>
          {text.end}
        </button>
      </div>
      <button
        key={turn}
        ref={button}
        type="button"
        className={`quiz-card ${revealed ? "is-revealed" : ""} ${color ? goalClass(color) : ""}`}
        onClick={() => setRevealed(true)}
      >
        {side(shown)}
        {card.scene && (revealed || hinted) && (
          <span className="scene-line">{card.scene.line}</span>
        )}
        {revealed ? (
          <span className="quiz-answer">{side(hidden)}</span>
        ) : (
          <span className="quiz-prompt">{text.reveal[hidden]}</span>
        )}
      </button>
      <span className="sr-only" aria-live="polite">
        {revealed ? card[hidden] : hinted && card.scene?.line}
      </span>
      {canHint && (
        <button
          type="button"
          className="btn quiz-hint"
          onClick={() => {
            setHinted(true);
            // The button goes away; Space on the card is the next step.
            button.current?.focus();
          }}
        >
          {text.hint}
        </button>
      )}
      <div className="quiz-answers" hidden={!revealed}>
        <button type="button" className="btn quiz-again" onClick={() => answer(false)}>
          <Icon name="back" size={14} /> {text.again}
        </button>
        <button type="button" className="btn success" onClick={() => answer(true)}>
          {text.knew} <Icon name="next" size={14} />
        </button>
      </div>
      <p className="quiz-keys">{revealed ? text.answerKeys : text.revealKeys}</p>
    </section>
  );
}

function QuizResult({
  round,
  onRepeat,
  onAgain,
  onExit,
}: {
  round: QuizRound<Card>;
  onRepeat: () => void;
  onAgain: () => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  const { skills } = useLearning();
  const text = copy.cards.quiz;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const colorOf = (card: Card) => cardColor(card, skills);
  const atOnce = round.total - round.missed.length;
  return (
    <div className="quiz-stage">
      <section className="quiz-panel" aria-labelledby="quiz-result">
        <h3 id="quiz-result" ref={heading} tabIndex={-1}>
          {text.result(atOnce, round.total)}
        </h3>
        {round.missed.length === 0 ? (
          <p>{text.allKnown}</p>
        ) : (
          <>
            <p>{text.missed}</p>
            <ul className="card-list">
              {round.missed.map(({ card }) => (
                <li key={card.id} className={colorOf(card) ? goalClass(colorOf(card)!) : undefined}>
                  <div>
                    <strong>{card.term}</strong>
                    <p>{card.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="actionsrow">
          <button type="button" className="btn primary" onClick={onExit}>
            {text.done}
          </button>
          {round.missed.length > 0 && (
            <button type="button" className="btn secondary" onClick={onRepeat}>
              {text.repeat}
            </button>
          )}
          <button type="button" className="btn" onClick={onAgain}>
            {text.newRound}
          </button>
        </div>
      </section>
    </div>
  );
}
