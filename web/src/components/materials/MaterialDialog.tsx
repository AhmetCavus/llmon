import type { Material, MaterialTag } from "@llmon/shared";
import { useState } from "react";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { confirmAction, Dialog } from "../Dialog";
import {
  checkMaterial,
  draftOf,
  MaterialFields,
  sameDraft,
  type MaterialDraft,
  type MaterialProblems,
} from "./MaterialFields";

const EMPTY: MaterialDraft = { label: "", text: "", tags: [], skillIds: [], roleIds: [] };

/**
 * Adds a note without a session, or edits a material: its label, text, tags, skills and roles.
 * Deleting asks first.
 */
export function MaterialDialog({
  material,
  knownTags,
  onSaved,
  onClose,
}: {
  material: Material | null;
  knownTags: readonly MaterialTag[];
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, failure } = useLearning();
  const text = copy.materials.dialog;
  const [draft, setDraft] = useState<MaterialDraft>(() => (material ? draftOf(material) : EMPTY));
  const [problems, setProblems] = useState<MaterialProblems>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isUnchanged = material !== null && sameDraft(draft, draftOf(material));

  async function save() {
    const found = checkMaterial(copy, draft);
    if (Object.keys(found).length > 0) {
      setProblems(found);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (material) {
        await session.api.updateMaterial(material.id, draft);
      } else {
        await session.api.createMaterial(draft);
      }
      await onSaved();
      notify(material ? text.saved : text.created);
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

  return (
    <Dialog title={material ? text.edit : text.add} wide onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <MaterialFields
          id="material"
          value={draft}
          problems={problems}
          knownTags={knownTags}
          links
          onChange={(next, changed) => {
            setDraft(next);
            setProblems((current) => ({ ...current, [changed]: undefined }));
          }}
        />
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        <footer className="actionsrow">
          <button className="btn primary" type="submit" disabled={busy || isUnchanged}>
            {text.save}
          </button>
          <button className="btn" type="button" onClick={onClose} disabled={busy}>
            {copy.common.cancel}
          </button>
          {material && (
            <button
              className="btn destructive push-end"
              type="button"
              onClick={() => void remove()}
              disabled={busy}
            >
              {text.delete}
            </button>
          )}
        </footer>
      </form>
    </Dialog>
  );
}
