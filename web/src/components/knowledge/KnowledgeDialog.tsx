import {
  findSkill,
  KNOWLEDGE_KINDS,
  KNOWLEDGE_LIMITS,
  KNOWLEDGE_STATES,
  toApiError,
  type KnowledgeItem,
  type KnowledgeKind,
  type KnowledgeState,
} from "@llmon/shared";
import { useState } from "react";
import { useSelectedConcept } from "../../lib/conceptMotion";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { linkHandler, profilePath } from "../../lib/router";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { useWizard, WizardNav, WizardPanel } from "../Wizard";
import { KnowledgeIcon } from "../learn/ConceptIcon";
import { LinkPicker } from "../materials/LinkPicker";

/**
 * Adds or edits a knowledge item: its name, type, state, note, skills and roles. Says what
 * separates knowledge from a skill, and can turn an item into a learning goal.
 */
export function KnowledgeDialog({
  item,
  onClose,
  onOpen,
}: {
  item: KnowledgeItem | null;
  onClose: () => void;
  /** Opens another item, for example the existing one after a duplicate name. */
  onOpen: (id: string) => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, skills, roles, refresh, failure } = useLearning();
  const text = copy.knowledge.dialog;
  useSelectedConcept(item?.id ?? null);
  const [form, setForm] = useState({
    name: item?.name ?? "",
    kind: item?.kind ?? ("technology" as KnowledgeKind),
    state: item?.state ?? ("to_learn" as KnowledgeState),
    note: item?.note ?? "",
    skillIds: item?.skillIds ?? [],
    roleIds: item?.roleIds ?? [],
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  /** The record of the same name that stands in the way. */
  const [existing, setExisting] = useState<{ kind: "item" | "skill"; id: string } | null>(null);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const sameSkill = findSkill(skills, form.name);

  /** Runs a change; a duplicate name offers the record that has it. */
  async function change(
    kind: "item" | "skill",
    work: () => Promise<unknown>,
    done: string,
    ...parts: Parameters<typeof refresh>
  ) {
    setBusy(true);
    setError("");
    setExisting(null);
    try {
      await work();
      await refresh(...parts);
      notify(done);
      onClose();
    } catch (failed) {
      const { code, details } = toApiError(failed);
      if (code === "duplicate") {
        const name = String(details.existingName ?? form.name);
        setExisting(details.existingId ? { kind, id: String(details.existingId) } : null);
        setError(kind === "item" ? text.duplicate(name) : text.skillExists(name));
      } else {
        setError(failure(failed));
      }
      setBusy(false);
    }
  }

  const wizard = useWizard({
    steps: [
      { id: "basics", title: text.steps.basics },
      { id: "links", title: text.steps.links },
    ],
    isNew: !item,
  });

  function save() {
    void change(
      "item",
      () => (item ? session.api.updateKnowledge(item.id, form) : session.api.createKnowledge(form)),
      text.saved,
      "knowledge",
    );
  }

  function remove() {
    if (item && confirmAction(text.removeConfirm(item.name))) {
      void change("item", () => session.api.deleteKnowledge(item.id), text.removed, "knowledge");
    }
  }

  function makeSkill() {
    if (!item) {
      return;
    }
    const links = [
      ...skills.filter((skill) => item.skillIds.includes(skill.id)),
      ...roles.filter((role) => item.roleIds.includes(role.id)),
    ].map((entry) => entry.name);
    if (confirmAction(text.toSkillConfirm(item.name, links.join(", ")))) {
      void change(
        "skill",
        () => session.api.makeKnowledgeSkill(item.id),
        text.madeSkill,
        "knowledge",
        "skills",
      );
    }
  }

  return (
    <Dialog
      title={item ? text.editTitle : text.addTitle}
      icon={<KnowledgeIcon state={form.state} size={32} />}
      onClose={onClose}
      actions={
        <>
          {item && (
            <>
              <DialogAction
                icon="trash"
                label={text.remove}
                tone="destructive"
                onClick={remove}
                disabled={busy}
              />
              <DialogAction icon="wedge" label={text.toSkill} onClick={makeSkill} disabled={busy} />
            </>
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
      error={
        error && (
          <>
            {error}{" "}
            {existing?.kind === "item" && (
              <button type="button" className="linkbtn" onClick={() => onOpen(existing.id)}>
                {text.openExisting}
              </button>
            )}
            {existing?.kind === "skill" && (
              <a
                className="linkbtn"
                href={profilePath("skills", { skill: existing.id })}
                onClick={linkHandler(profilePath("skills", { skill: existing.id }))}
              >
                {text.openSkill}
              </a>
            )}
          </>
        )
      }
    >
      <form className="form" {...wizard.formProps(save)}>
        <WizardPanel wizard={wizard} id="basics">
          <p className="hint">{copy.knowledge.difference}</p>
          <label>
            {text.name}
            <input
              required
              maxLength={KNOWLEDGE_LIMITS.name}
              value={form.name}
              placeholder={text.namePlaceholder}
              onChange={(event) => set("name", event.target.value)}
            />
          </label>
          {sameSkill && (
            <p className="notice-line" role="note">
              {text.isSkill(sameSkill.name)}
            </p>
          )}
          <div className="dual">
            <label>
              {text.kind}
              <select
                value={form.kind}
                onChange={(event) => set("kind", event.target.value as KnowledgeKind)}
              >
                {KNOWLEDGE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {copy.knowledge.kinds[kind]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {text.state}
              <select
                value={form.state}
                onChange={(event) => set("state", event.target.value as KnowledgeState)}
              >
                {KNOWLEDGE_STATES.map((state) => (
                  <option key={state} value={state}>
                    {copy.knowledge.states[state]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </WizardPanel>
        <WizardPanel wizard={wizard} id="links">
          <label>
            {text.note}
            <textarea
              rows={2}
              maxLength={KNOWLEDGE_LIMITS.note}
              value={form.note}
              placeholder={text.notePlaceholder}
              onChange={(event) => set("note", event.target.value)}
            />
          </label>
          <LinkPicker
            skillIds={form.skillIds}
            roleIds={form.roleIds}
            onSkills={(ids) => set("skillIds", ids)}
            onRoles={(ids) => set("roleIds", ids)}
          />
        </WizardPanel>
      </form>
    </Dialog>
  );
}
