import { MATERIAL_LIMITS } from "@llmon/shared";
import { useEffect, useRef, useState } from "react";
import { useLearning } from "../../lib/learning";
import type { NotePages, PageRow } from "../../lib/notePages";
import { PAGE_FILE_TYPES, pictureUrl } from "../../lib/pageFiles";
import { usePreferences } from "../../lib/preferences";
import { Dialog } from "../Dialog";
import { Icon } from "../Icon";

/**
 * A note's pages: small pictures that open large, and a button that takes photos and PDF
 * files. `onFiles` and `onRemove` let Focus store each change at once.
 */
export function PagesField({
  noteId,
  pages,
  busy,
  onFiles,
  onRemove,
}: {
  noteId: string | null;
  pages: NotePages;
  busy: boolean;
  onFiles: (files: File[]) => void;
  onRemove: (row: PageRow) => void;
}) {
  const { copy } = usePreferences();
  const { session } = useLearning();
  const text = copy.materials.pages;
  const input = useRef<HTMLInputElement>(null);
  const problem = useRef<HTMLParagraphElement>(null);
  const [shown, setShown] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);
  const { rows } = pages;
  const isLocked = busy || pages.reading;

  // Stored pages are read one after the other, each once.
  const wanted = rows.find((row) => row.id && !row.picture && !loaded[row.id]);
  const wantedId = wanted?.id;
  useEffect(() => {
    if (!noteId || !wantedId || failed) {
      return;
    }
    let isCurrent = true;
    session.api.materialPage(noteId, wantedId).then(
      ({ data }) => {
        if (isCurrent) {
          setLoaded((current) => ({ ...current, [wantedId]: data }));
        }
      },
      () => {
        if (isCurrent) {
          setFailed(true);
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [failed, noteId, session.api, wantedId]);

  // Saving is further down the dialog, so its problem may be out of sight.
  useEffect(() => {
    if (pages.error) {
      problem.current?.scrollIntoView({ block: "nearest" });
    }
  }, [pages.error]);

  const urlOf = (row: PageRow) => {
    const data = row.picture?.data ?? (row.id ? loaded[row.id] : undefined);
    return data ? pictureUrl(data) : null;
  };
  const picture = (row: PageRow, index: number) => {
    const url = urlOf(row);
    return url ? (
      <img src={url} width={row.width} height={row.height} alt={text.page(index + 1)} />
    ) : (
      <span className="hint">{failed ? text.missing : copy.common.loading}</span>
    );
  };
  const open = shown === null ? undefined : rows[shown];

  return (
    <section className="note-pages" aria-label={text.title}>
      <div className="part">
        <h3>{text.title}</h3>
        <span className="meta">{text.count(rows.length, MATERIAL_LIMITS.pages)}</span>
      </div>
      {rows.length > 0 && (
        <ul className="page-grid">
          {rows.map((row, index) => (
            <li key={row.key}>
              <button
                type="button"
                className="page-thumb"
                aria-label={text.open(index + 1)}
                onClick={() => setShown(index)}
              >
                {picture(row, index)}
              </button>
              <button
                type="button"
                className="icon-btn page-remove"
                aria-label={text.remove(index + 1)}
                title={text.remove(index + 1)}
                disabled={isLocked}
                onClick={() => onRemove(row)}
              >
                <Icon name="close" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {failed && (
        <button type="button" className="linkbtn" onClick={() => setFailed(false)}>
          {copy.common.retry}
        </button>
      )}
      {pages.error && (
        <p ref={problem} className="alert error" role="alert">
          {pages.error}
        </p>
      )}
      <div className="actionsrow">
        <input
          ref={input}
          type="file"
          hidden
          multiple
          accept={PAGE_FILE_TYPES}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = "";
            if (files.length > 0) {
              onFiles(files);
            }
          }}
        />
        <button
          type="button"
          className="btn secondary"
          disabled={isLocked || rows.length >= MATERIAL_LIMITS.pages}
          onClick={() => input.current?.click()}
        >
          <Icon name="upload" size={16} /> {pages.reading ? text.reading : text.add}
        </button>
      </div>
      <p className="hint">{text.hint}</p>
      {open && shown !== null && (
        <Dialog title={text.pageOf(shown + 1, rows.length)} wide onClose={() => setShown(null)}>
          <div className="page-view">{picture(open, shown)}</div>
          {rows.length > 1 && (
            <div className="actionsrow page-steps">
              <button
                type="button"
                className="btn"
                disabled={shown === 0}
                onClick={() => setShown(shown - 1)}
              >
                <Icon name="back" size={14} /> {text.previous}
              </button>
              <button
                type="button"
                className="btn"
                disabled={shown === rows.length - 1}
                onClick={() => setShown(shown + 1)}
              >
                {text.next} <Icon name="next" size={14} />
              </button>
            </div>
          )}
        </Dialog>
      )}
    </section>
  );
}
