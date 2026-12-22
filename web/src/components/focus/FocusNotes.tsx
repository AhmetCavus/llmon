import type { Material, MaterialTag } from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import { FocusNotePages, type SettlePages } from "./FocusNotePages";
import {
  MaterialNoteFields,
  MaterialTagFields,
  type MaterialDraft,
  type MaterialProblems,
} from "../materials/MaterialFields";

/**
 * The session's notes in Focus: a list to choose from and an editor for the chosen one. The
 * screen owns the draft, so it can save it when the learner switches notes, finishes or
 * closes.
 */
export function FocusNotes({
  notes,
  selectedId,
  draft,
  problems,
  knownTags,
  busy,
  dirty,
  onAdd,
  onSelect,
  onChange,
  onSave,
  onDelete,
  onPagesSaved,
  settlePages,
}: {
  notes: readonly Material[];
  selectedId: string | null;
  draft: MaterialDraft | null;
  problems: MaterialProblems;
  knownTags: readonly MaterialTag[];
  busy: boolean;
  dirty: boolean;
  onAdd: () => void;
  onSelect: (id: string) => void;
  onChange: (next: MaterialDraft, changed: keyof MaterialDraft) => void;
  onSave: () => void;
  onDelete: () => void;
  onPagesSaved: () => Promise<void>;
  settlePages: SettlePages;
}) {
  const { copy } = usePreferences();
  const text = copy.focus.notes;
  const selected = notes.find((note) => note.id === selectedId);
  return (
    <section className="focus-notes" aria-labelledby="focus-notes-title">
      <div className="part">
        <h3 id="focus-notes-title">{text.title}</h3>
        <button type="button" className="btn secondary" onClick={onAdd} disabled={busy}>
          <Icon name="plus" size={14} /> {text.add}
        </button>
      </div>
      {notes.length === 0 ? (
        <p className="meta">{text.empty}</p>
      ) : (
        <div className="focus-note-list chip-row" role="group" aria-label={text.list}>
          {notes.map((note) => (
            <button
              type="button"
              key={note.id}
              className="chip edu-small"
              aria-pressed={note.id === selectedId}
              onClick={() => onSelect(note.id)}
              disabled={busy}
            >
              {note.id === selectedId && draft ? draft.label || note.label : note.label}
            </button>
          ))}
        </div>
      )}
      {draft && selectedId ? (
        <>
          <MaterialNoteFields
            id="focus-note"
            value={draft}
            problems={problems}
            onChange={onChange}
          />
          <MaterialTagFields
            id="focus-note"
            value={draft}
            problems={problems}
            knownTags={knownTags}
            onChange={onChange}
          />
          {selected && (
            <FocusNotePages
              key={selected.id}
              note={selected}
              onSaved={onPagesSaved}
              settle={settlePages}
            />
          )}
          <div className="actionsrow focus-note-actions">
            <button
              type="button"
              className="btn destructive"
              onClick={onDelete}
              disabled={busy}
              aria-label={`${copy.materials.dialog.delete}: ${draft.label}`}
            >
              <Icon name="trash" size={14} /> {copy.materials.dialog.delete}
            </button>
            <button type="button" className="btn" onClick={onSave} disabled={busy || !dirty}>
              {copy.common.save}
            </button>
          </div>
        </>
      ) : (
        notes.length > 0 && <p className="meta">{text.choose}</p>
      )}
    </section>
  );
}
