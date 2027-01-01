import { parseCards, type Card, type SkillColor } from "@llmon/shared";
import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import type { LearnerCards } from "../../lib/cards";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { CardDialog } from "../cards/CardDialog";
import {
  CardColorPicker,
  checkCard,
  ExperienceSelect,
  type CardProblems,
} from "../cards/CardFields";
import { CardList } from "../cards/CardList";
import { Icon } from "../Icon";

export type CardEntry = ReturnType<typeof useCardEntry>;

/**
 * The card being typed in Focus. The screen owns it, so learning, the quiz and the finish step keep it
 * and closing Focus can store it. The experience entry and the colour stay chosen for the next card.
 */
export function useCardEntry(
  add: LearnerCards["add"],
  { sessionId, skillId }: { sessionId: string | null; skillId: string | null },
) {
  const { copy } = usePreferences();
  const { failure } = useLearning();
  const [term, setTerm] = useState("");
  const [description, setDescription] = useState("");
  const [experienceId, setExperienceId] = useState<string | null>(null);
  const [color, setColor] = useState<SkillColor | null>(null);
  const [problems, setProblems] = useState<CardProblems>({});
  const [busy, setBusy] = useState(false);
  /** The last result, shown in the panel: the app's notice line is behind the full screen. */
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const text = copy.cards;

  async function store(cards: { term: string; description: string }[]): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      await add(
        cards.map((card) => ({ ...card, skillId, experienceId, color })),
        sessionId,
      );
      setMessage({ text: text.added(cards.length), failed: false });
      return true;
    } catch (failed) {
      setMessage({ text: failure(failed), failed: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  /** Adds the typed card; false when it is not complete or could not be stored. */
  async function submit(): Promise<boolean> {
    if (busy) {
      return false;
    }
    const found = checkCard(copy, { term, description });
    setProblems(found);
    const isComplete = Object.keys(found).length === 0;
    if (!isComplete || !(await store([{ term, description }]))) {
      return false;
    }
    setTerm("");
    setDescription("");
    return true;
  }

  /** Adds a card per pasted line; lines that are none, or all when it fails, go to the field. */
  async function paste(pasted: string) {
    const { cards, rest } = parseCards(pasted);
    const isStored = cards.length > 0 && !busy && (await store(cards));
    const left = isStored ? rest : pasted.split(/\s*\n\s*/);
    setTerm((current) => [current, ...left].join(" ").trim());
    if (isStored && rest.length > 0) {
      setMessage({ text: text.addedSome(cards.length, rest.length), failed: false });
    }
  }

  return {
    term,
    description,
    experienceId,
    skillId,
    color,
    problems,
    busy,
    message,
    setTerm: (next: string) => {
      setTerm(next);
      setProblems((current) => ({ ...current, term: undefined }));
    },
    setDescription: (next: string) => {
      setDescription(next);
      setProblems((current) => ({ ...current, description: undefined }));
    },
    setExperienceId,
    setColor,
    submit,
    paste,
    /** Stores a typed card before Focus is left; false when it would be lost. */
    settle: async () => (term.trim() || description.trim() ? submit() : true),
  };
}

/** The session's cards in Focus: a form that takes one after the other, and the list. */
export function FocusCards({
  cards,
  entry,
  canLearn,
  onLearn,
  onChanged,
}: {
  cards: readonly Card[];
  entry: CardEntry;
  canLearn: boolean;
  onLearn: () => void;
  onChanged: () => Promise<void>;
}) {
  const { copy } = usePreferences();
  const text = copy.cards;
  const [editing, setEditing] = useState<Card | null>(null);
  const termField = useRef<HTMLInputElement>(null);
  const descriptionField = useRef<HTMLTextAreaElement>(null);

  async function add() {
    if (await entry.submit()) {
      termField.current?.focus();
    }
  }

  const isPlainEnter = (event: KeyboardEvent) =>
    event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing;

  function onPaste(event: ClipboardEvent) {
    const pasted = event.clipboardData.getData("text").trim();
    const isList = pasted.includes("\n");
    if (isList) {
      event.preventDefault();
      void entry.paste(pasted);
    }
  }

  return (
    <section className="focus-notes focus-cards" aria-labelledby="focus-cards-title">
      <div className="part">
        <h3 id="focus-cards-title">{text.title}</h3>
        <button type="button" className="btn secondary" onClick={onLearn} disabled={!canLearn}>
          <Icon name="play" size={14} /> {text.learn.open}
        </button>
      </div>
      <form
        className="form card-entry"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
      >
        <label>
          {text.fields.term}
          <input
            ref={termField}
            value={entry.term}
            placeholder={text.fields.termPlaceholder}
            aria-invalid={Boolean(entry.problems.term) || undefined}
            onChange={(event) => entry.setTerm(event.target.value)}
            onPaste={onPaste}
            onKeyDown={(event) => {
              if (isPlainEnter(event)) {
                event.preventDefault();
                descriptionField.current?.focus();
              }
            }}
          />
          {entry.problems.term && <small className="danger">{entry.problems.term}</small>}
        </label>
        <label>
          {text.fields.description}
          <textarea
            ref={descriptionField}
            rows={2}
            value={entry.description}
            placeholder={text.fields.descriptionPlaceholder}
            aria-invalid={Boolean(entry.problems.description) || undefined}
            onChange={(event) => entry.setDescription(event.target.value)}
            onKeyDown={(event) => {
              if (isPlainEnter(event)) {
                event.preventDefault();
                void add();
              }
            }}
          />
          {entry.problems.description && (
            <small className="danger">{entry.problems.description}</small>
          )}
        </label>
        <ExperienceSelect value={entry.experienceId} onChange={entry.setExperienceId} />
        <CardColorPicker value={entry.color} skillId={entry.skillId} onChange={entry.setColor} />
        <div className="actionsrow">
          <button type="submit" className="btn" disabled={entry.busy}>
            <Icon name="plus" size={14} /> {text.add}
          </button>
          <small className="hint">{text.entryHint}</small>
        </div>
      </form>
      {entry.message && (
        <p
          className={entry.message.failed ? "alert error" : "meta"}
          role={entry.message.failed ? "alert" : "status"}
        >
          {entry.message.text}
        </p>
      )}
      {cards.length > 0 && <CardList cards={cards} onEdit={setEditing} />}
      {editing && (
        <CardDialog card={editing} onChanged={onChanged} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}
