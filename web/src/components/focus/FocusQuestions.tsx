import type { Question } from "@llmon/shared";
import { useState } from "react";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import {
  isEmptyQuestion,
  newQuestion,
  questionInput,
  questionProblem,
  type QuestionRow,
} from "../../lib/questionRows";
import type { LearnerQuestions } from "../../lib/questions";
import type { QuestionSuggestionList } from "../../lib/questionSuggestions";
import { Icon } from "../Icon";
import { QuestionDialog } from "../questions/QuestionDialog";
import { QuestionEditor, useKeyFocus } from "../questions/QuestionEditor";
import { QuestionList } from "../questions/QuestionList";
import { QuestionSuggestions } from "../questions/QuestionSuggestions";

/** The newest questions shown before the learner asks for all. */
const FIRST = 5;

export type QuestionEntry = ReturnType<typeof useQuestionEntry>;

/**
 * The question being typed in Focus. The screen owns it, so practising and the finish step keep
 * it and closing Focus can store it.
 */
export function useQuestionEntry(add: LearnerQuestions["add"], skillId: string | null) {
  const { copy } = usePreferences();
  const { failure } = useLearning();
  const [row, setRow] = useState<QuestionRow>(newQuestion);
  const [busy, setBusy] = useState(false);
  /** The last result, shown in the panel: the app's notice line is behind the full screen. */
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);

  /** Adds the typed question and starts an empty one; null when it could not be stored. */
  async function submit(): Promise<QuestionRow | null> {
    if (busy) {
      return null;
    }
    const problem = questionProblem(copy, row);
    if (problem) {
      setMessage({ text: problem, failed: true });
      return null;
    }
    setBusy(true);
    setMessage(null);
    try {
      await add(questionInput(row, skillId));
      const following = newQuestion();
      setRow(following);
      setMessage({ text: copy.questions.added, failed: false });
      return following;
    } catch (failed) {
      setMessage({ text: failure(failed), failed: true });
      return null;
    } finally {
      setBusy(false);
    }
  }

  return {
    row,
    busy,
    message,
    change: (patch: Partial<QuestionRow>) => {
      setRow((current) => ({ ...current, ...patch }));
      setMessage(null);
    },
    submit,
    /** Stores a typed question before Focus is left; false when it would be lost. */
    settle: async () => isEmptyQuestion(row) || (await submit()) !== null,
  };
}

/** The Q&A of the session's skill in Focus: a form that takes one after the other, and the list. */
export function FocusQuestions({
  questions,
  entry,
  skill,
  suggestions,
  canQuiz,
  onQuiz,
  onChanged,
}: {
  questions: readonly Question[];
  entry: QuestionEntry;
  /** The name of the skill in focus. */
  skill: string;
  suggestions: QuestionSuggestionList;
  canQuiz: boolean;
  onQuiz: () => void;
  onChanged: () => Promise<void>;
}) {
  const { copy } = usePreferences();
  const text = copy.questions;
  const [editing, setEditing] = useState<Question | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [form, focus] = useKeyFocus<HTMLFormElement>();
  const shown = showAll ? questions : questions.slice(0, FIRST);

  async function add() {
    const following = await entry.submit();
    if (following) {
      focus(following.key);
    }
  }

  return (
    <section className="focus-notes focus-cards" aria-labelledby="focus-questions-title">
      <div className="part">
        <h3 id="focus-questions-title">{text.title}</h3>
        <button type="button" className="btn secondary" onClick={onQuiz} disabled={!canQuiz}>
          <Icon name="play" size={14} /> {text.quiz.open}
        </button>
      </div>
      <form
        ref={form}
        className="form card-entry"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void add();
        }}
      >
        <QuestionEditor
          skill={skill}
          row={entry.row}
          onChange={entry.change}
          onFocus={focus}
          isShort
        />
        <div className="actionsrow">
          <button type="submit" className="btn" data-key="after" disabled={entry.busy}>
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
      <QuestionSuggestions suggestions={suggestions} />
      {shown.length > 0 && <QuestionList questions={shown} onEdit={setEditing} />}
      {shown.length < questions.length && (
        <button type="button" className="btn edu-small" onClick={() => setShowAll(true)}>
          {text.showAll(questions.length)}
        </button>
      )}
      {editing && (
        <QuestionDialog question={editing} onChanged={onChanged} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}
