import type { Card, CardSave } from "@llmon/shared";
import { useState } from "react";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { useWizard, WizardNav, WizardPanel } from "../Wizard";
import {
  CardColorPicker,
  checkCard,
  ExperienceSelect,
  SkillSelect,
  type CardProblems,
} from "./CardFields";
import { SceneField } from "./SceneField";

/**
 * Adds a card without a session, or edits or deletes one: its texts and where it belongs. Deleting asks first.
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
  onAdd?: (card: CardSave) => Promise<unknown>;
  onChanged: () => Promise<void>;
  onClose: () => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, failure } = useLearning();
  const text = copy.cards;
  const [form, setForm] = useState({
    term: card?.term ?? "",
    description: card?.description ?? "",
    skillId: card ? card.skillId : skillId,
    experienceId: card?.experienceId ?? null,
    color: card?.color ?? null,
  });
  const [line, setLine] = useState(card?.scene?.line ?? "");
  const [problems, setProblems] = useState<CardProblems>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const wizard = useWizard({
    steps: [
      { id: "card", title: text.steps.card },
      { id: "links", title: text.steps.links },
    ],
    isNew: !card,
  });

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
    void run(
      async () => (card ? session.api.updateCard(card.id, texts) : onAdd?.(texts)),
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
        <WizardPanel wizard={wizard} id="links">
          <SkillSelect
            value={form.skillId}
            onChange={(next) => setForm({ ...form, skillId: next })}
          />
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
