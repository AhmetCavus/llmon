import {
  answerRound,
  cardColor,
  correctAnswers,
  isChoice,
  isDue,
  nextQuestion,
  QUIZ_HIDES,
  startRound,
  type Card,
  type CardQuestion,
  type QuizHide,
  type QuizRound,
  type SkillColor,
} from "@llmon/shared";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import { goalClass } from "../learn/GoalTag";
import { ChoiceTurn, RecallTurn } from "./QuizTurn";

export type QuizDeck = { id: string; name: string; cards: readonly Card[] };

/**
 * The quiz: choose the cards and the side to hide, then recall one card at a time in the
 * middle of the screen, or answer one of its questions, and see the result. A missed card
 * comes back in the same round with the same question.
 * Every answer is stored when it is given (`onAnswer`); leaving loses only the round.
 */
export function CardQuiz({
  decks,
  onAnswer,
  onColor,
  onExit,
}: {
  decks: readonly QuizDeck[];
  onAnswer: (id: string, knew: boolean, questionId: string | null) => Promise<void>;
  /** The colour of the card on screen for the stage behind it; null without one. */
  onColor: (color: SkillColor | null) => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  const { skills, today, failure } = useLearning();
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

  function start(
    cards: readonly Card[],
    ask: (card: Card) => CardQuestion | null = (card) => nextQuestion(card, today),
  ) {
    setError("");
    setRound(startRound(cards, hide, Math.random, ask));
  }

  /** Asks the missed cards once more, with the questions that were missed. */
  function repeat(missed: QuizRound<Card>["missed"]) {
    const asked = new Map(missed.map(({ card, question }) => [card, question]));
    start([...asked.keys()], (card) => asked.get(card) ?? null);
  }

  function store(knew: boolean) {
    const entry = round?.queue[0];
    if (!entry) {
      return;
    }
    const { card, question } = entry;
    onAnswer(card.id, knew, question?.id ?? null).catch((failed: unknown) =>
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
        <QuizCards
          round={round}
          color={color}
          onStore={store}
          onAdvance={(knew) => setRound(answerRound(round, knew))}
          onExit={onExit}
        />
      </>
    );
  }
  return (
    <>
      {problem}
      <QuizResult
        round={round}
        onRepeat={() => repeat(round.missed)}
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
  const withQuestions = cards.filter((card) => card.questions.length > 0).length;
  const hasSides = withQuestions < cards.length || cards.length === 0;
  const hasSeveral = cards.some((card) => card.questions.length > 1);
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
        {hasSides && (
          <Choice
            label={withQuestions > 0 ? text.hideOthers : text.hide}
            chosen={hide}
            onPick={onHide}
            options={QUIZ_HIDES.map((id) => ({ id, name: text.hides[id] }))}
          />
        )}
        <p className="hint">
          {which === "due" ? text.dueHint : text.allHint} {hasSeveral && text.severalHint}
        </p>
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

/** One card at a time; how it is asked and answered is up to its turn. */
function QuizCards({
  round,
  color,
  onStore,
  onAdvance,
  onExit,
}: {
  round: QuizRound<Card>;
  color: SkillColor | null;
  onStore: (knew: boolean) => void;
  onAdvance: (knew: boolean) => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  const text = copy.cards.quiz;
  /** Counts the cards shown, so the same card shown twice starts hidden again. */
  const [turn, setTurn] = useState(0);
  const stage = useRef<HTMLElement>(null);
  // A long card before it may have been scrolled down.
  useEffect(() => stage.current?.closest("dialog")?.scrollTo({ top: 0 }), [turn]);
  const keys = useRef<((event: KeyboardEvent) => void) | null>(null);
  const { card, hidden, question } = round.queue[0]!;
  const known = round.total - round.queue.length;
  const colorClass = color ? goalClass(color) : "";

  function next(knew: boolean) {
    setTurn(turn + 1);
    onAdvance(knew);
  }

  function onKeyDown(event: KeyboardEvent) {
    // Enter held down must not press the button of the next step as well.
    if (event.key === "Enter" && event.repeat) {
      event.preventDefault();
      return;
    }
    keys.current?.(event);
  }

  return (
    <section
      ref={stage}
      className="quiz-stage"
      aria-label={text.title}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="quiz-progress">
        <span role="status">{text.progress(known, round.total)}</span>
        <span className="quiz-bar" aria-hidden="true">
          <span style={{ width: `${(known / round.total) * 100}%` }} />
        </span>
        <button type="button" className="btn edu-small" onClick={onExit}>
          {text.end}
        </button>
      </div>
      {question && isChoice(question) ? (
        <ChoiceTurn
          key={turn}
          card={card}
          question={question}
          color={colorClass}
          keys={keys}
          onChecked={onStore}
          onNext={next}
        />
      ) : (
        <RecallTurn
          key={turn}
          card={card}
          hidden={hidden}
          question={question}
          color={colorClass}
          keys={keys}
          onAnswer={(knew) => {
            onStore(knew);
            next(knew);
          }}
        />
      )}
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
              {round.missed.map(({ card, question }) => (
                <li key={card.id} className={colorOf(card) ? goalClass(colorOf(card)!) : undefined}>
                  <div>
                    <strong>{question?.text ?? card.term}</strong>
                    <p>
                      {question
                        ? correctAnswers(question)
                            .map((answer) => answer.text)
                            .join("\n")
                        : card.description}
                    </p>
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
