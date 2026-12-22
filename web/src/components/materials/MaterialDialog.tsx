import { MATERIAL_LIMITS, type Material, type MaterialTag } from "@llmon/shared";
import { useState } from "react";
import { useLearning } from "../../lib/learning";
import { useNotePages } from "../../lib/notePages";
import { useNotice } from "../../lib/notice";
import { isPdf } from "../../lib/pageFiles";
import { dateText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { useWizard, WizardNav, WizardPanel } from "../Wizard";
import {
  checkMaterial,
  draftOf,
  MaterialNoteFields,
  MaterialTagFields,
  sameDraft,
  type MaterialDraft,
  type MaterialProblems,
} from "./MaterialFields";
import { PagesField } from "./PagesField";

const EMPTY: MaterialDraft = { label: "", text: "", tags: [], skillIds: [], roleIds: [] };

/**
 * Adds a note without a session, or edits a material: its label, text, pages, tags, skills and
 * roles. The note is stored before its pages; when a page fails, the dialog stays open on the
 * stored note. The dialog opens on the pages step with `upload` and when the note has some.
 * Deleting asks first.
 */
export function MaterialDialog({
  material: opened,
  upload = false,
  knownTags,
  onSaved,
  onClose,
}: {
  material: Material | null;
  upload?: boolean;
  knownTags: readonly MaterialTag[];
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const { session, today, failure } = useLearning();
  const text = copy.materials.dialog;
  /** Set once the note is stored while the dialog stays open, so saving again updates it. */
  const [stored, setStored] = useState<Material | null>(null);
  const material = stored ?? opened;
  const pages = useNotePages(opened);
  const [draft, setDraft] = useState<MaterialDraft>(() => (material ? draftOf(material) : EMPTY));
  const [problems, setProblems] = useState<MaterialProblems>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isUnchanged = material !== null && sameDraft(draft, draftOf(material)) && !pages.changed;

  const startsWithPages = upload || Boolean(opened?.pages.length);
  const wizard = useWizard({
    steps: [
      { id: "note", title: text.steps.note },
      { id: "pages", title: text.steps.pages },
      { id: "links", title: text.steps.links },
    ],
    start: startsWithPages ? "pages" : "note",
    isNew: !material,
  });

  /** A note without a label is named after its first file: a PDF's name, else the date. */
  async function addFiles(files: File[]) {
    const added = await pages.add(files);
    const first = files[0];
    if (added === 0 || !first) {
      return;
    }
    const label = isPdf(first)
      ? first.name.replace(/\.pdf$/i, "").slice(0, MATERIAL_LIMITS.label)
      : copy.materials.pages.defaultLabel(dateText(locale, today));
    setDraft((current) => (current.label.trim() ? current : { ...current, label }));
    setProblems((current) => ({ ...current, label: undefined }));
  }

  async function save() {
    const found = checkMaterial(copy, draft);
    if (Object.keys(found).length > 0) {
      setProblems(found);
      wizard.open(found.label || found.text ? "note" : "links");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const saved = material
        ? await session.api.updateMaterial(material.id, draft)
        : await session.api.createMaterial(draft);
      setStored(saved);
      const hasAllPages = await pages.save(saved.id);
      await onSaved();
      if (!hasAllPages) {
        wizard.open("pages");
        setBusy(false);
        return;
      }
      notify(opened ? text.saved : text.created);
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  async function remove() {
    if (!material || !confirmAction(text.deleteConfirm(material.label))) {
      return;
    }
    setBusy(true);
    try {
      await session.api.deleteMaterial(material.id);
      await onSaved();
      notify(text.deleted);
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  const change = (next: MaterialDraft, changed: keyof MaterialDraft) => {
    setDraft(next);
    setProblems((current) => ({ ...current, [changed]: undefined }));
  };

  return (
    <Dialog
      title={opened ? text.edit : upload ? copy.materials.upload : text.add}
      wide
      onClose={onClose}
      actions={
        <>
          {material && (
            <DialogAction
              icon="trash"
              label={text.delete}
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
            disabled={busy || pages.reading || isUnchanged}
          />
        </>
      }
      steps={<WizardNav wizard={wizard} />}
      error={error}
    >
      <form className="form" {...wizard.formProps(() => void save())}>
        <WizardPanel wizard={wizard} id="note">
          <MaterialNoteFields id="material" value={draft} problems={problems} onChange={change} />
        </WizardPanel>
        <WizardPanel wizard={wizard} id="pages">
          <PagesField
            noteId={material?.id ?? null}
            pages={pages}
            busy={busy}
            onFiles={(files) => void addFiles(files)}
            onRemove={pages.remove}
          />
        </WizardPanel>
        <WizardPanel wizard={wizard} id="links">
          <MaterialTagFields
            id="material"
            value={draft}
            problems={problems}
            knownTags={knownTags}
            links
            onChange={change}
          />
        </WizardPanel>
      </form>
    </Dialog>
  );
}
