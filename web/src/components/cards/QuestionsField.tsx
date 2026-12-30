import {
  QUESTION_LIMITS,
  questionInputSchema,
  type CardQuestion,
  type Copy,
  type QuestionInput,
} from "@llmon/shared";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";

type AnswerRow = { key: string; text: string; correct: boolean };
/** A question as the dialog edits it; `key` is stable for React, `id` for the server. */
export type QuestionRow = { key: string; id?: string; text: string; answers: AnswerRow[] };

let next = 0;
const newKey = () => `question-${++next}`;
const newAnswer = (correct: boolean): AnswerRow => ({ key: newKey(), text: "", correct });

export const questionRows = (questions: readonly CardQuestion[]): QuestionRow[] =>
  questions.map(({ id, text, answers }) => ({
    key: newKey(),
    id,
    text,
    answers: answers.map((answer) => ({ ...answer, key: newKey() })),
  }));

const written = (row: QuestionRow) => row.answers.filter((answer) => answer.text.trim());
const isEmpty = (row: QuestionRow) => !row.text.trim() && written(row).length === 0;

const toInput = (row: QuestionRow): QuestionInput => ({
  id: row.id,
  text: row.text,
  answers: written(row).map(({ text, correct }) => ({ text, correct })),
});

/** The questions to save; empty answers and questions are left out. */
export const savedQuestions = (rows: readonly QuestionRow[]): QuestionInput[] =>
  rows.filter((row) => !isEmpty(row)).map(toInput);

/** What keeps a question from being saved; null when nothing does. */
export function questionProblem(copy: Copy, row: QuestionRow): string | null {
  const parsed = questionInputSchema.safeParse(toInput(row));
  if (parsed.success || isEmpty(row)) {
    return null;
  }
  const { path, message } = parsed.error.issues[0]!;
  const text = copy.cards.questions;
  if (message === "no_correct_answer") {
    return text.needsCorrect;
  }
  if (message === "required") {
    return text.needsText;
  }
  return copy.cards.fields.tooLong(
    path[0] === "text" ? QUESTION_LIMITS.text : QUESTION_LIMITS.answer,
  );
}

/**
 * The questions of a card. One is open for editing, the others are a line each. Enter goes
 * from the question to its answers and on to the next answer.
 */
export function QuestionsField({
  rows,
  openKey,
  showProblems,
  onOpen,
  onChange,
}: {
  rows: readonly QuestionRow[];
  openKey: string | null;
  /** After a failed save; before it an unfinished question is no problem. */
  showProblems: boolean;
  onOpen: (key: string | null) => void;
  onChange: (rows: QuestionRow[]) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.cards.questions;
  const field = useRef<HTMLDivElement>(null);
  /** The input that gets the focus once it is on the page. */
  const [focus, setFocus] = useState<string | null>(null);
  useEffect(() => {
    if (focus) {
      field.current?.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus();
      setFocus(null);
    }
  }, [focus]);

  const change = (key: string, patch: Partial<QuestionRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  function add() {
    const row = { key: newKey(), text: "", answers: [newAnswer(true), newAnswer(false)] };
    onChange([...rows, row]);
    onOpen(row.key);
    setFocus(row.key);
  }

  function remove(row: QuestionRow) {
    onChange(rows.filter(({ key }) => key !== row.key));
    setFocus("add");
  }

  return (
    <div className="questions" ref={field}>
      <p className="hint">{text.hint}</p>
      {rows.length > 0 && (
        <ol>
          {rows.map((row, index) => {
            const isOpen = row.key === openKey;
            const problem = showProblems ? questionProblem(copy, row) : null;
            const correct = written(row).filter((answer) => answer.correct).length;
            return (
              <li key={row.key}>
                <div className="question-head">
                  <button
                    type="button"
                    className="question-title"
                    aria-expanded={isOpen}
                    onClick={() => onOpen(isOpen ? null : row.key)}
                  >
                    <Icon name={isOpen ? "up" : "down"} size={14} />
                    <span>
                      <strong>{row.text.trim() || text.untitled(index + 1)}</strong>
                      <small className="meta">{text.summary(written(row).length, correct)}</small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={text.remove(index + 1)}
                    title={text.remove(index + 1)}
                    onClick={() => remove(row)}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
                {problem && (
                  <small className="danger" role="alert">
                    {problem}
                  </small>
                )}
                {isOpen && (
                  <QuestionEditor
                    row={row}
                    onChange={(patch) => change(row.key, patch)}
                    onFocus={setFocus}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div className="actionsrow">
        <button
          type="button"
          className="btn"
          data-key="add"
          disabled={rows.length >= QUESTION_LIMITS.questions}
          onClick={add}
        >
          <Icon name="plus" size={14} /> {text.add}
        </button>
      </div>
    </div>
  );
}

function QuestionEditor({
  row,
  onChange,
  onFocus,
}: {
  row: QuestionRow;
  onChange: (patch: Partial<QuestionRow>) => void;
  /** Moves the focus to an answer, or to `add`. */
  onFocus: (key: string) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.cards.questions;
  const { answers } = row;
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

  /** From the last answer: a new one, or the button for the next question if it is empty. */
  function goOn(index: number) {
    const following = index + 1 < answers.length ? answers[index + 1] : undefined;
    if (following) {
      onFocus(following.key);
    } else if (canAdd && answers[index]?.text.trim()) {
      addAnswer();
    } else {
      onFocus("add");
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
          onKeyDown={onEnter(() => (answers.length > 0 ? goOn(-1) : addAnswer()))}
        />
      </label>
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
      </div>
      <div className="actionsrow">
        <button type="button" className="chip" disabled={!canAdd} onClick={addAnswer}>
          <Icon name="plus" size={13} /> {text.addAnswer}
        </button>
      </div>
    </div>
  );
}
