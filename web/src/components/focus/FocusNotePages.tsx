import type { Material } from "@llmon/shared";
import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { useNotePages, type PageRow } from "../../lib/notePages";
import { usePreferences } from "../../lib/preferences";
import { confirmAction } from "../Dialog";
import { PagesField } from "../materials/PagesField";

/** Stores what the open note's pages still hold; false when something could not be stored. */
export type SettlePages = MutableRefObject<(() => Promise<boolean>) | null>;

/**
 * The pages of the open note in Focus. Every change is stored at once, as notes are. A page
 * that is not stored yet exists only here, so Focus calls `settle` before it leaves the note.
 */
export function FocusNotePages({
  note,
  onSaved,
  settle,
}: {
  note: Material;
  onSaved: () => Promise<void>;
  settle: SettlePages;
}) {
  const { copy } = usePreferences();
  const pages = useNotePages(note);
  const [busy, setBusy] = useState(false);
  // Changes run one after the other, so no page is ever sent twice.
  const work = useRef<Promise<boolean>>(Promise.resolve(true));
  const enqueue = (task: () => Promise<boolean>) => {
    work.current = work.current.then(task);
    return work.current;
  };

  async function store(): Promise<boolean> {
    if (!pages.hasPending()) {
      return true;
    }
    setBusy(true);
    const isStored = await pages.save(note.id);
    await onSaved();
    setBusy(false);
    return isStored;
  }

  useEffect(() => {
    settle.current = () => enqueue(store);
    return () => {
      settle.current = null;
    };
  });

  const add = (files: File[]) =>
    enqueue(async () => {
      await pages.add(files);
      return store();
    });

  function remove(row: PageRow) {
    const number = pages.rows.indexOf(row) + 1;
    if (confirmAction(copy.materials.pages.removeConfirm(number))) {
      pages.remove(row);
      void enqueue(store);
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
      {!busy && pages.saveError && (
        <button type="button" className="btn" onClick={() => void enqueue(store)}>
          {copy.common.retry}
        </button>
      )}
    </>
  );
}
