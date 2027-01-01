import type { Question, QuestionSave } from "@llmon/shared";
import { useId, useState, type FormEvent } from "react";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import {
  newQuestion,
  questionInput,
  questionProblem,
  questionRow,
  type QuestionRow,
} from "../../lib/questionRows";
import { SkillSelect } from "../cards/CardFields";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { QuestionEditor, useKeyFocus } from "./QuestionEditor";

/** Adds a question, or edits or deletes one. Deleting asks first. */
export function QuestionDialog({
  question,
  skillId: startSkill = null,
  onAdd,
  onChanged,
  onClose,
}: {
  question: Question | null;
  /** The skill a new question starts with. */
  skillId?: string | null;
  onAdd?: (question: QuestionSave) => Promise<void>;
  onChanged: () => Promise<void>;
  onClose: () => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, skills, failure } = useLearning();
  const text = copy.questions;
  const formId = useId();
  const [row, setRow] = useState<QuestionRow>(() =>
    question ? questionRow(question) : newQuestion(),
  );
  const [skillId, setSkillId] = useState(question ? question.skillId : startSkill);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, focus] = useKeyFocus<HTMLFormElement>();

  /** Runs a change and closes; when it fails, the dialog stays open and says why. */
  async function run(change: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError("");
    try {
      await change();
      await onChanged();
      notify(done);
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const problem = questionProblem(copy, row);
    setError(problem);
    if (problem) {
      return;
    }
    const input = questionInput(row, skillId);
    void run(
      async () => (question ? session.api.updateQuestion(question.id, input) : onAdd?.(input)),
      question ? text.saved : text.added,
    );
  }

  function remove() {
    if (question && confirmAction(text.deleteConfirm)) {
      void run(() => session.api.deleteQuestion(question.id), text.deleted);
    }
  }

  return (
    <Dialog
      title={question ? text.edit : text.add}
      wide
      onClose={onClose}
      actions={
        <>
          {question && (
            <DialogAction
              icon="trash"
              label={text.delete}
              tone="destructive"
              onClick={remove}
              disabled={busy}
            />
          )}
          <DialogAction
            icon="save"
            label={text.save}
            tone="primary"
            form={formId}
            disabled={busy}
          />
        </>
      }
      error={error}
    >
      <form className="form" id={formId} ref={form} noValidate onSubmit={save}>
        <p className="hint">{text.hint}</p>
        <QuestionEditor
          row={row}
          skill={skills.find((skill) => skill.id === skillId)?.name ?? ""}
          onChange={(patch) => setRow({ ...row, ...patch })}
          onFocus={focus}
        />
        <SkillSelect value={skillId} onChange={setSkillId} data-key="after" />
      </form>
    </Dialog>
  );
}
