import { answerRound, isDue, startRound, type Round, type SkillColor } from "@llmon/shared";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import { goalClass } from "../learn/GoalTag";
import { ChoiceChips } from "./ChoiceChips";

export type Deck<T> = { id: string; name: string; items: readonly T[] };

/** What the screen around a practice gives it. */
export type PracticeProps<T> = {
  decks: readonly Deck<T>[];
  /** Stores an answer; it is called when the answer is given. */
  onAnswer: (id: string, knew: boolean) => Promise<void>;
  /** The colour of what is on screen for the stage behind it; null without one. */
  onColor: (color: SkillColor | null) => void;
  onExit: () => void;
};

/** How one entry appears outside its turn: in the result and when it could not be stored. */
export type Described = {
  id: string;
  title: string;
  text: string;
  color: SkillColor | null;
};

/** What the current turn does with a key pressed on the stage. */
export type TurnKeys = { current: ((event: KeyboardEvent) => void) | null };

export type TurnProps<E> = {
  entry: E;
  /** The class of the entry's colour. */
  color: string;
  keys: TurnKeys;
  /** Stores the answer; the entry stays on screen until `onNext`. */
  onStore: (knew: boolean) => void;
  onNext: (knew: boolean) => void;
};

type PracticeCopy = {
  title: string;
  deck: string;
  dueHint: string;
  allHint: string;
  start: (count: number) => string;
  end: string;
  allKnown: string;
};

/**
 * Learning cards and the quiz share this: choose what to practise, go through it one at a time
 * in the middle of the screen, and see the result. What was missed comes back in the same
 * round. Every answer is stored when it is given; leaving loses only the round.
 */
export function Practice<T extends { id: string; due: string }, E>({
  decks,
  text,
  options,
  entriesOf,
  describe,
  turn,
  onAnswer,
  onColor,
  onExit,
}: PracticeProps<T> & {
  text: PracticeCopy;
  /** Further choices before the start. */
  options?: ReactNode;
  entriesOf: (items: readonly T[]) => readonly E[];
  describe: (entry: E) => Described;
  turn: (props: TurnProps<E>) => ReactNode;
}) {
  const { copy } = usePreferences();
  const { failure } = useLearning();
  const [round, setRound] = useState<Round<E> | null>(null);
  const [error, setError] = useState("");

  const current = round?.queue[0];
  const shown = current === undefined ? null : describe(current);
  const color = shown?.color ?? null;
  const latestOnColor = useRef(onColor);
  latestOnColor.current = onColor;
  useEffect(() => {
    latestOnColor.current(color);
    return () => latestOnColor.current(null);
  }, [color]);

  function start(entries: readonly E[]) {
    setError("");
    setRound(startRound(entries));
  }

  function store(knew: boolean) {
    if (shown) {
      onAnswer(shown.id, knew).catch((failed: unknown) =>
        setError(copy.practice.notStored(shown.title, failure(failed))),
      );
    }
  }

  const problem = error && (
    <p className="alert error" role="alert">
      {error}
    </p>
  );
  if (!round) {
    return (
      <Setup
        decks={decks}
        text={text}
        options={options}
        onStart={(items) => start(entriesOf(items))}
        onExit={onExit}
      />
    );
  }
  if (round.queue.length > 0) {
    return (
      <>
        {problem}
        <Turns
          round={round}
          text={text}
          color={color}
          turn={turn}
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
      <Result
        round={round}
        allKnown={text.allKnown}
        missed={round.missed.map(describe)}
        onRepeat={() => start(round.missed)}
        onAgain={() => setRound(null)}
        onExit={onExit}
      />
    </>
  );
}

function Setup<T extends { id: string; due: string }>({
  decks,
  text,
  options,
  onStart,
  onExit,
}: {
  decks: readonly Deck<T>[];
  text: PracticeCopy;
  options: ReactNode;
  onStart: (items: readonly T[]) => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  const { today } = useLearning();
  const common = copy.practice;
  const [deckId, setDeckId] = useState(
    () => (decks.find((deck) => deck.items.length > 0) ?? decks[0])?.id,
  );
  const [wanted, setWanted] = useState<"due" | "all" | null>(null);
  const all = decks.find((entry) => entry.id === deckId)?.items ?? [];
  const due = all.filter((item) => isDue(item, today));
  /** What is due, unless nothing is or the learner wants all. */
  const which = due.length === 0 ? "all" : (wanted ?? "due");
  const items = which === "due" ? due : all;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="practice-stage">
      <section className="practice-panel" aria-labelledby="practice-title">
        <h3 id="practice-title" ref={heading} tabIndex={-1}>
          {text.title}
        </h3>
        {decks.length > 1 && (
          <ChoiceChips
            label={text.deck}
            chosen={deckId}
            onPick={setDeckId}
            options={decks.map(({ id, name, items: inDeck }) => ({
              id,
              name: common.withCount(name, inDeck.length),
              disabled: inDeck.length === 0,
            }))}
          />
        )}
        <ChoiceChips
          label={common.which}
          chosen={which}
          onPick={setWanted}
          options={[
            { id: "due", name: common.withCount(common.due, due.length), disabled: !due.length },
            { id: "all", name: common.withCount(common.all, all.length) },
          ]}
        />
        {options}
        <p className="hint">{which === "due" ? text.dueHint : text.allHint}</p>
        <div className="actionsrow">
          <button
            type="button"
            className="btn primary"
            disabled={items.length === 0}
            onClick={() => onStart(items)}
          >
            <Icon name="play" size={14} /> {text.start(items.length)}
          </button>
          <button type="button" className="btn" onClick={onExit}>
            {copy.common.cancel}
          </button>
        </div>
      </section>
    </div>
  );
}

/** One entry at a time; how it is asked and answered is up to its turn. */
function Turns<E>({
  round,
  text,
  color,
  turn,
  onStore,
  onAdvance,
  onExit,
}: {
  round: Round<E>;
  text: PracticeCopy;
  color: SkillColor | null;
  turn: (props: TurnProps<E>) => ReactNode;
  onStore: (knew: boolean) => void;
  onAdvance: (knew: boolean) => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  /** Counts the turns, so an entry shown twice starts hidden again. */
  const [count, setCount] = useState(0);
  const stage = useRef<HTMLElement>(null);
  // A long entry before it may have been scrolled down.
  useEffect(() => stage.current?.closest("dialog")?.scrollTo({ top: 0 }), [count]);
  const keys = useRef<TurnKeys["current"]>(null);
  const known = round.total - round.queue.length;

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
      className="practice-stage"
      aria-label={text.title}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="practice-progress">
        <span role="status">{copy.practice.progress(known, round.total)}</span>
        <span className="practice-bar" aria-hidden="true">
          <span style={{ width: `${(known / round.total) * 100}%` }} />
        </span>
        <button type="button" className="btn edu-small" onClick={onExit}>
          {text.end}
        </button>
      </div>
      <Turn
        key={count}
        turn={turn}
        entry={round.queue[0]!}
        color={color ? goalClass(color) : ""}
        keys={keys}
        onStore={onStore}
        onNext={(knew) => {
          setCount(count + 1);
          onAdvance(knew);
        }}
      />
    </section>
  );
}

/** Gives each turn a place of its own, so its state ends with it. */
const Turn = <E,>({
  turn,
  ...props
}: TurnProps<E> & { turn: (props: TurnProps<E>) => ReactNode }) => turn(props);

function Result({
  round,
  allKnown,
  missed,
  onRepeat,
  onAgain,
  onExit,
}: {
  round: Round<unknown>;
  allKnown: string;
  missed: readonly Described[];
  onRepeat: () => void;
  onAgain: () => void;
  onExit: () => void;
}) {
  const { copy } = usePreferences();
  const text = copy.practice;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="practice-stage">
      <section className="practice-panel" aria-labelledby="practice-result">
        <h3 id="practice-result" ref={heading} tabIndex={-1}>
          {text.result(round.total - missed.length, round.total)}
        </h3>
        {missed.length === 0 ? (
          <p>{allKnown}</p>
        ) : (
          <>
            <p>{text.missed}</p>
            <ul className="card-list">
              {missed.map((entry) => (
                <li key={entry.id} className={entry.color ? goalClass(entry.color) : undefined}>
                  <div>
                    <strong>{entry.title}</strong>
                    <p>{entry.text}</p>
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
          {missed.length > 0 && (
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
