import type { Material } from "@llmon/shared";
import { useState } from "react";
import { useNotePages, type PageRow } from "../../lib/notePages";
import { usePreferences } from "../../lib/preferences";
import { confirmAction } from "../Dialog";
import { PagesField } from "../materials/PagesField";

/** The pages of the open note in Focus. Every change is stored at once, as notes are. */
export function FocusNotePages({
  note,
  onSaved,
}: {
  note: Material;
  onSaved: () => Promise<void>;
}) {
  const { copy } = usePreferences();
  const pages = useNotePages(note);
  const [busy, setBusy] = useState(false);

  async function store() {
    setBusy(true);
    await pages.save(note.id);
    await onSaved();
    setBusy(false);
  }

  async function add(files: File[]) {
    if ((await pages.add(files)) > 0) {
      await store();
    }
  }

  function remove(row: PageRow) {
    const number = pages.rows.indexOf(row) + 1;
    if (confirmAction(copy.materials.pages.removeConfirm(number))) {
      pages.remove(row);
      void store();
    }
  }

  return (
    <>
      <PagesField
        noteId={note.id}
        pages={pages}
        busy={busy}
        onFiles={(files) => void add(files)}
        onRemove={remove}
      />
      {!busy && pages.changed && pages.error && (
        <button type="button" className="btn" onClick={() => void store()}>
          {copy.common.retry}
        </button>
      )}
    </>
  );
}
