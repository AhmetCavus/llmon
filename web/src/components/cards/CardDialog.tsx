import type { Card, CardSave } from "@llmon/shared";
import { useState } from "react";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { useWizard, WizardNav, WizardPanel } from "../Wizard";
import { CardColorPicker, checkCard, ExperienceSelect, type CardProblems } from "./CardFields";
import { QuestionsField, questionProblem, questionRows, savedQuestions } from "./QuestionsField";
import { SceneField } from "./SceneField";

/**
 * Adds a card without a session, or edits or deletes one: its texts, its questions and where
 * it belongs. Deleting asks first.
 */
export function CardDialog({
  card,
  skillId = null,
  onAdd,
  onChanged,
  onClose,
}: {
  card: Card | null;
  /** The skill a new card starts with. */
  skillId?: string | null;
  onAdd?: (card: CardSave) => Promise<void>;
  onChanged: () => Promise<void>;
  onClose: () => void;
}) {
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const { session, skills, failure } = useLearning();
  const text = copy.cards;
  const [form, setForm] = useState({
    term: card?.term ?? "",
    description: card?.description ?? "",
    skillId: card ? card.skillId : skillId,
    experienceId: card?.experienceId ?? null,
    color: card?.color ?? null,
  });
  const [line, setLine] = useState(card?.scene?.line ?? "");
  const [questions, setQuestions] = useState(() => questionRows(card?.questions ?? []));
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  const [showProblems, setShowProblems] = useState(false);
  const [problems, setProblems] = useState<CardProblems>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const wizard = useWizard({
    steps: [
      { id: "card", title: text.steps.card },
      { id: "questions", title: text.steps.questions },
      { id: "links", title: text.steps.links },
    ],
    isNew: !card,
  });
  const bySkillName = [...skills].sort((a, b) => a.name.localeCompare(b.name, locale));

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

  function save() {
    const texts = { ...form, scene: line.trim() ? { line } : null };
    const found = checkCard(copy, texts);
    setProblems(found);
    if (Object.keys(found).length > 0) {
      wizard.open("card");
      return;
    }
    const unfinished = questions.find((row) => questionProblem(copy, row));
    setShowProblems(Boolean(unfinished));
    if (unfinished) {
      setOpenQuestion(unfinished.key);
      wizard.open("questions");
      return;
    }
    const saved = { ...texts, questions: savedQuestions(questions) };
    void run(
      async () => (card ? session.api.updateCard(card.id, saved) : onAdd?.(saved)),
      card ? text.saved : text.added(1),
    );
  }

  function remove() {
    if (card && confirmAction(text.deleteConfirm(card.term))) {
      void run(() => session.api.deleteCard(card.id), text.deleted);
    }
  }

  const field = (name: "term" | "description") => ({
    value: form[name],
    "aria-invalid": Boolean(problems[name]) || undefined,
    onChange: (event: { target: { value: string } }) => {
      setForm({ ...form, [name]: event.target.value });
      setProblems({ ...problems, [name]: undefined });
    },
  });

  return (
    <Dialog
      title={card ? text.edit : text.add}
      wide
      onClose={onClose}
      actions={
        <>
          {card && (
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
            form={wizard.formId}
            disabled={busy}
          />
        </>
      }
      steps={<WizardNav wizard={wizard} />}
      error={error}
    >
      <form className="form" {...wizard.formProps(save)}>
        <WizardPanel wizard={wizard} id="card">
          <label>
            {text.fields.term}
            <input {...field("term")} />
            {problems.term && <small className="danger">{problems.term}</small>}
          </label>
          <label>
            {text.fields.description}
            <textarea rows={5} {...field("description")} />
            {problems.description && <small className="danger">{problems.description}</small>}
          </label>
          <SceneField
            card={form}
            value={line}
            problem={problems.scene}
            onChange={(next) => {
              setLine(next);
              setProblems({ ...problems, scene: undefined });
            }}
          />
        </WizardPanel>
        <WizardPanel wizard={wizard} id="questions">
          <QuestionsField
            rows={questions}
            openKey={openQuestion}
            showProblems={showProblems}
            onOpen={setOpenQuestion}
            onChange={setQuestions}
          />
        </WizardPanel>
        <WizardPanel wizard={wizard} id="links">
          <label>
            {text.fields.skill}
            <select
              value={form.skillId ?? ""}
              onChange={(event) => setForm({ ...form, skillId: event.target.value || null })}
            >
              <option value="">{text.fields.noSkill}</option>
              {bySkillName.map((skill) => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </select>
          </label>
          <ExperienceSelect
            value={form.experienceId}
            onChange={(experienceId) => setForm({ ...form, experienceId })}
          />
          <CardColorPicker
            value={form.color}
            skillId={form.skillId}
            onChange={(color) => setForm({ ...form, color })}
          />
        </WizardPanel>
      </form>
    </Dialog>
  );
}
