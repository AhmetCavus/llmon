import { QUESTION_LIMITS } from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { newQuestion, writtenAnswers, type QuestionRow } from "../../lib/questionRows";
import { Icon } from "../Icon";
import { QuestionEditor, useKeyFocus } from "./QuestionEditor";

/** Several questions in a dialog: one is open for editing, the others are a line each. */
export function QuestionsField({
  rows,
  skill,
  openKey,
  onOpen,
  onChange,
}: {
  rows: readonly QuestionRow[];
  skill: string;
  openKey: string | null;
  onOpen: (key: string | null) => void;
  onChange: (rows: QuestionRow[]) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.questions.fields;
  const [field, focus] = useKeyFocus<HTMLDivElement>();

  const change = (key: string, patch: Partial<QuestionRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  function add() {
    const row = newQuestion();
    onChange([...rows, row]);
    onOpen(row.key);
    focus(row.key);
  }

  function remove(row: QuestionRow) {
    onChange(rows.filter(({ key }) => key !== row.key));
    focus("after");
  }

  return (
    <div className="questions" ref={field}>
      <p className="hint">{copy.questions.hint}</p>
      {rows.length > 0 && (
        <ol>
          {rows.map((row, index) => {
            const isOpen = row.key === openKey;
            const answers = writtenAnswers(row);
            const correct = answers.filter((answer) => answer.correct).length;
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
                      <small className="meta">{text.summary(answers.length, correct)}</small>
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
                {row.error && (
                  <small className="danger" role="alert">
                    {row.error}
                  </small>
                )}
                {isOpen && (
                  <QuestionEditor
                    row={row}
                    skill={skill}
                    onChange={(patch) => change(row.key, patch)}
                    onFocus={focus}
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
          data-key="after"
          disabled={rows.length >= QUESTION_LIMITS.questions}
          onClick={add}
        >
          <Icon name="plus" size={14} /> {copy.questions.add}
        </button>
      </div>
    </div>
  );
}
