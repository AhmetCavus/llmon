import { MATERIAL_LIMITS, toApiError, type Material, type MaterialPage } from "@llmon/shared";
import { useRef, useState } from "react";
import { useLearning } from "./learning";
import { PageFileError, pagesOfFile, type PagePicture } from "./pageFiles";
import { usePreferences } from "./preferences";

/** A page as shown: a stored one has an id, a new one its picture. */
export type PageRow = {
  key: string;
  id?: string;
  width: number;
  height: number;
  picture?: PagePicture;
};

let next = 0;
const rowOf = (page: MaterialPage): PageRow => ({ key: page.id, ...page });

/**
 * The pages of a note while it is edited. Adding and removing change only what is shown;
 * `save` stores the changes once the note itself is stored, and keeps what failed.
 */
export function useNotePages(note: Material | null) {
  const { copy } = usePreferences();
  const { session, failure } = useLearning();
  const { api } = session;
  const text = copy.materials.pages;
  const [rows, setShown] = useState<PageRow[]>(() => (note?.pages ?? []).map(rowOf));
  // The current rows for `save`, which may run right after `add` in the same event.
  const latest = useRef(rows);
  const removed = useRef<string[]>([]);
  const [changed, setChanged] = useState(false);
  const [reading, setReading] = useState(false);
  // Kept apart, so storing the good files does not erase why another one was refused.
  const [refused, setRefused] = useState("");
  const [saveError, setSaveError] = useState("");

  const setRows = (value: PageRow[]) => {
    latest.current = value;
    setShown(value);
  };

  const problem = (failed: unknown, file: File): string =>
    failed instanceof PageFileError
      ? text.problems[failed.problem](file.name)
      : text.problems.unreadable(file.name);

  /** Adds the pages of the chosen files; files that cannot be added whole are named. */
  async function add(files: readonly File[]): Promise<number> {
    setReading(true);
    setRefused("");
    const problems: string[] = [];
    let added = 0;
    for (const file of files) {
      try {
        const pictures = await pagesOfFile(file, MATERIAL_LIMITS.pages - latest.current.length);
        setRows([
          ...latest.current,
          ...pictures.map((picture) => ({
            key: `page-${++next}`,
            width: picture.width,
            height: picture.height,
            picture,
          })),
        ]);
        added += pictures.length;
      } catch (failed) {
        problems.push(problem(failed, file));
      }
    }
    setRefused(problems.join(" "));
    setReading(false);
    if (added > 0) {
      setChanged(true);
    }
    return added;
  }

  function remove(row: PageRow) {
    setRows(latest.current.filter((entry) => entry.key !== row.key));
    if (row.id) {
      removed.current = [...removed.current, row.id];
    }
    setRefused("");
    setSaveError("");
    setChanged(true);
  }

  /** Stores the changes for a stored note; false when some could not be stored. */
  async function save(noteId: string): Promise<boolean> {
    setSaveError("");
    try {
      while (removed.current.length > 0) {
        const id = removed.current[0]!;
        await api.deleteMaterialPage(noteId, id).catch((failed: unknown) => {
          if (toApiError(failed).code !== "not_found") {
            throw failed;
          }
        });
        removed.current = removed.current.slice(1);
      }
      // One after the other, so the pages keep their order; the first failure stops.
      for (const row of latest.current) {
        if (!row.id && row.picture) {
          const { id } = await api.addMaterialPage(noteId, row.picture);
          setRows(
            latest.current.map((entry) => (entry.key === row.key ? { ...entry, id } : entry)),
          );
        }
      }
      setChanged(false);
      return true;
    } catch (failed) {
      setSaveError(text.notStored(failure(failed)));
      return false;
    }
  }

  /** Whether a change is not stored yet, read at the time of the call. */
  const hasPending = () => removed.current.length > 0 || latest.current.some((row) => !row.id);
  const error = [saveError, refused].filter(Boolean).join(" ");

  return { rows, changed, reading, error, saveError, hasPending, add, remove, save };
}

export type NotePages = ReturnType<typeof useNotePages>;
