import { useState, type FormEvent } from "react";
import { BRIEF_LIMITS, toApiError, type Brief } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { navigate } from "../../lib/router";
import { Dialog } from "../Dialog";

/** The brief's review page; `job` follows an analysis that was just started. */
export const briefPath = (id: string, job?: string | null) =>
  `/skills/briefs/${id}${job ? `?${new URLSearchParams({ job })}` : ""}`;

/**
 * Add a project brief (title, optional link, description) or edit one. Adding opens the
 * brief's review, where its analysis runs.
 */
export function BriefDialog({
  brief,
  onClose,
  onSaved,
}: {
  brief: Pick<Brief, "id" | "title" | "url" | "description"> | null;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, refresh, failure } = useLearning();
  const text = copy.briefs;
  const [form, setForm] = useState({
    title: brief?.title ?? "",
    url: brief?.url ?? "",
    description: brief?.description ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent) {
    event.preventDefault();
    if (form.description.trim().length < BRIEF_LIMITS.minDescription) {
      setError(text.tooShort);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (brief) {
        await session.api.updateBrief(brief.id, form);
        await refresh("briefs");
        notify(text.saved);
        onSaved?.();
        onClose();
        return;
      }
      const created = await session.api.createBrief(form);
      await refresh("briefs");
      notify(text.saved);
      onClose();
      navigate(briefPath(created.brief.id, created.job?.id));
    } catch (failed) {
      const code = toApiError(failed).code;
      setError(
        code === "invalid_input" && form.url && !/^https?:\/\//i.test(form.url)
          ? text.invalidUrl
          : code === "brief_limit"
            ? text.limit
            : failure(failed),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title={brief ? text.editTitle : text.addTitle} onClose={onClose} wide>
      {!brief && <p>{text.addLead}</p>}
      <form className="form" onSubmit={save}>
        <label>
          {text.title}
          <input
            required
            maxLength={BRIEF_LIMITS.title}
            value={form.title}
            placeholder={text.titlePlaceholder}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
        </label>
        <label>
          {text.url}
          <input
            type="text"
            inputMode="url"
            maxLength={BRIEF_LIMITS.url}
            value={form.url}
            placeholder="https://"
            onChange={(event) => setForm({ ...form, url: event.target.value })}
          />
          <small className="hint">{text.urlHint}</small>
        </label>
        <label>
          {text.description}
          <textarea
            required
            rows={10}
            maxLength={BRIEF_LIMITS.description}
            value={form.description}
            placeholder={text.descriptionPlaceholder}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
          />
        </label>
        {error && (
          <p className="alert error" role="alert">
            {error}
          </p>
        )}
        <footer>
          <button className="btn primary" type="submit" disabled={busy}>
            {brief ? text.saveChanges : text.save}
          </button>
          <button className="btn" type="button" onClick={onClose} disabled={busy}>
            {copy.common.cancel}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
