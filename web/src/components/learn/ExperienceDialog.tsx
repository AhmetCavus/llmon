import { useState } from "react";
import { EXPERIENCE_LIMITS, toApiError, type Experience } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { useWizard, WizardNav, WizardPanel } from "../Wizard";
import { names } from "./parts";

/** Add, edit or delete one experience entry by hand. */
export function ExperienceDialog({
  entry,
  onClose,
}: {
  entry: Experience | null;
  onClose: () => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, refresh, failure } = useLearning();
  const text = copy.experience;
  const [form, setForm] = useState({
    organization: entry?.organization ?? "",
    role: entry?.role ?? "",
    start: entry?.start ?? "",
    end: entry?.end ?? "",
    ongoing: entry?.ongoing ?? false,
    description: entry?.description ?? "",
    skills: entry?.skills.join(", ") ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const wizard = useWizard({
    steps: [
      { id: "position", title: text.steps.position },
      { id: "work", title: text.steps.work },
    ],
    isNew: !entry,
  });

  async function save() {
    if (!form.organization.trim() && !form.role.trim()) {
      setError(text.needsName);
      wizard.open("position");
      return;
    }
    if (form.start && form.end && !form.ongoing && form.end < form.start) {
      setError(text.endBeforeStart);
      wizard.open("position");
      return;
    }
    setBusy(true);
    setError("");
    const input = {
      organization: form.organization,
      role: form.role,
      start: form.start || null,
      end: form.ongoing ? null : form.end || null,
      ongoing: form.ongoing,
      description: form.description,
      skills: names(form.skills),
    };
    try {
      if (entry) {
        await session.api.updateExperience(entry.id, input);
      } else {
        await session.api.createExperience(input);
      }
      await refresh("experience", "briefs");
      notify(text.saved);
      onClose();
    } catch (failed) {
      setError(toApiError(failed).code === "experience_limit" ? text.limit : failure(failed));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!entry || !confirmAction(text.removeConfirm)) {
      return;
    }
    setBusy(true);
    try {
      await session.api.deleteExperience(entry.id);
      await refresh("experience", "skills", "briefs");
      notify(text.removed);
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  return (
    <Dialog
      title={entry ? text.editTitle : text.addTitle}
      onClose={onClose}
      actions={
        <>
          {entry && (
            <DialogAction
              icon="trash"
              label={copy.common.delete}
              tone="destructive"
              onClick={() => void remove()}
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
      <form className="form" {...wizard.formProps(() => void save())}>
        <WizardPanel wizard={wizard} id="position">
          <div className="dual">
            <label>
              {text.organization}
              <input
                maxLength={EXPERIENCE_LIMITS.organization}
                value={form.organization}
                onChange={(event) => set("organization", event.target.value)}
              />
            </label>
            <label>
              {text.role}
              <input
                maxLength={EXPERIENCE_LIMITS.role}
                value={form.role}
                onChange={(event) => set("role", event.target.value)}
              />
            </label>
          </div>
          <div className="dual">
            <label>
              {text.start}
              <input
                type="month"
                value={form.start}
                onChange={(event) => set("start", event.target.value)}
              />
            </label>
            <label>
              {text.end}
              <input
                type="month"
                value={form.end}
                disabled={form.ongoing}
                onChange={(event) => set("end", event.target.value)}
              />
            </label>
          </div>
          <label className="checkrow">
            <input
              type="checkbox"
              checked={form.ongoing}
              onChange={(event) => set("ongoing", event.target.checked)}
            />
            {text.ongoing}
          </label>
        </WizardPanel>
        <WizardPanel wizard={wizard} id="work">
          <label>
            {text.description}
            <textarea
              rows={4}
              maxLength={EXPERIENCE_LIMITS.description}
              value={form.description}
              onChange={(event) => set("description", event.target.value)}
            />
          </label>
          <label>
            {text.skills}
            <input
              value={form.skills}
              placeholder={text.skillsHint}
              onChange={(event) => set("skills", event.target.value)}
            />
          </label>
        </WizardPanel>
      </form>
    </Dialog>
  );
}
