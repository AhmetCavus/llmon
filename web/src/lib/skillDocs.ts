import { useCallback, useEffect, useState } from "react";
import { DOC_LIMITS, docsOutline, toApiError, type SkillDoc } from "@llmon/shared";
import { useLearning } from "./learning";
import { usePreferences } from "./preferences";

/** A documentation entry as the skill dialog edits it; a new one has no id yet. */
export type DocRow = {
  key: string;
  id?: string;
  label: string;
  text: string;
  /** What the server holds, to send only changed entries. */
  stored: { label: string; text: string } | null;
  error: string;
};

let next = 0;
const rowOf = (doc: SkillDoc): DocRow => ({
  key: doc.id,
  id: doc.id,
  label: doc.label,
  text: doc.text,
  stored: { label: doc.label, text: doc.text },
  error: "",
});
const isEmpty = (row: DocRow) => !row.id && !row.label.trim() && !row.text.trim();
const isChanged = (row: DocRow) =>
  !row.stored || row.stored.label !== row.label.trim() || row.stored.text !== row.text;

/**
 * The documentation shown in the skill dialog. Nothing is sent until `save`, which runs after
 * the skill itself is stored. An entry that cannot be stored keeps its text and its error, and
 * the next save tries it again.
 */
export function useSkillDocs(skillId: string | null) {
  const { copy } = usePreferences();
  const { session, failure } = useLearning();
  const { api } = session;
  const text = copy.skillProfile.docs;
  const [rows, setRows] = useState<DocRow[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">(skillId ? "loading" : "ready");
  const [attempt, setAttempt] = useState(0);

  // Only for the skill the dialog was opened with; one created here starts from its rows.
  const [openedId] = useState(skillId);
  useEffect(() => {
    if (!openedId) {
      return;
    }
    let current = true;
    setState("loading");
    api.skillDocs(openedId).then(
      (docs) => {
        if (current) {
          setRows(docs.map(rowOf));
          setState("ready");
        }
      },
      (failed) => {
        if (current) {
          failure(failed);
          setState("failed");
        }
      },
    );
    return () => {
      current = false;
    };
    // `failure` changes with the language only; that must not load the entries again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, openedId, attempt]);

  const add = () =>
    setRows((current) => [
      ...current,
      { key: `doc-${++next}`, label: "", text: "", stored: null, error: "" },
    ]);
  const update = (key: string, patch: Pick<Partial<DocRow>, "label" | "text">) =>
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch, error: "" } : row)),
    );
  const remove = (row: DocRow) => {
    setRows((current) => current.filter((entry) => entry.key !== row.key));
    if (row.id) {
      setRemoved((current) => [...current, row.id!]);
    }
  };

  const problemOf = (row: DocRow): string => {
    if (isEmpty(row)) {
      return "";
    }
    if (!row.label.trim()) {
      return text.needsLabel;
    }
    if (!row.text.trim()) {
      return text.needsText;
    }
    return row.text.length > DOC_LIMITS.text ? text.tooLong : "";
  };

  /** Marks entries that cannot be saved; false when there are any. */
  function check(): boolean {
    const checked = rows.map((row) => ({ ...row, error: problemOf(row) }));
    setRows(checked);
    return checked.every((row) => !row.error);
  }

  /** Stores the changes for a stored skill; returns the labels that could not be stored. */
  async function save(id: string): Promise<string[]> {
    const failedLabels: string[] = [];
    const stillRemoved: string[] = [];
    for (const docId of removed) {
      try {
        await api.deleteSkillDoc(id, docId);
      } catch (failed) {
        const alreadyGone = toApiError(failed).code === "not_found";
        if (!alreadyGone) {
          failure(failed);
          stillRemoved.push(docId);
          failedLabels.push(text.removedEntry);
        }
      }
    }
    const result: DocRow[] = [];
    for (const row of rows) {
      if (isEmpty(row)) {
        continue;
      }
      if (!isChanged(row)) {
        result.push(row);
        continue;
      }
      const input = { label: row.label, text: row.text };
      try {
        const saved = row.id
          ? await api.updateSkillDoc(id, row.id, input)
          : await api.createSkillDoc(id, input);
        result.push({ ...rowOf(saved), key: row.key });
      } catch (failed) {
        result.push({ ...row, error: failure(failed) });
        failedLabels.push(row.label.trim());
      }
    }
    setRows(result);
    setRemoved(stillRemoved);
    return failedLabels;
  }

  return {
    rows,
    state,
    add,
    update,
    remove,
    check,
    save,
    retry: useCallback(() => setAttempt((count) => count + 1), []),
    /** Labels and headings as they are in the dialog, saved or not. */
    outline: () => docsOutline(rows),
  };
}

export type SkillDocs = ReturnType<typeof useSkillDocs>;
