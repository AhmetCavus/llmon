import { useState, type FormEvent } from "react";
import { PLAN_LIMITS, sessionEvidenceSchema, type Copy, type Session } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";

export type EvidenceValue = { note: string; link: string };

export type EvidenceProblems = Partial<Record<keyof EvidenceValue, string>>;

/** The evidence as the server will store it, or the fields that are wrong, named. */
export function checkEvidence(
  copy: Copy,
  value: EvidenceValue,
): { evidence: { note: string; link: string } } | { problems: EvidenceProblems } {
  const parsed = sessionEvidenceSchema.safeParse(value);
  if (parsed.success) {
    return { evidence: parsed.data };
  }
  const text = copy.plan.session;
  const problems: EvidenceProblems = {};
  for (const issue of parsed.error.issues) {
    if (issue.path[0] === "link") {
      problems.link = text.evidenceInvalidLink;
    } else if (issue.path[0] === "note") {
      problems.note = text.evidenceTooLong(PLAN_LIMITS.evidenceNote);
    }
  }
  return { problems };
}

export const evidenceOf = (session: Session): EvidenceValue => ({
  note: session.evidenceNote,
  link: session.evidenceLink,
});

export const sameEvidence = (a: EvidenceValue, b: EvidenceValue) =>
  a.note.trim() === b.note.trim() && a.link.trim() === b.link.trim();

/** The note and link fields of a completed session, without a form of their own. */
export function EvidenceFields({
  id,
  value,
  problems,
  onChange,
}: {
  id: string;
  value: EvidenceValue;
  problems: EvidenceProblems;
  onChange: (value: EvidenceValue) => void;
}) {
  const { copy } = usePreferences();
  const text = copy.plan.session;
  return (
    <fieldset className="evidence-fields">
      <legend>{text.evidence}</legend>
      <label>
        {text.evidenceNote}
        <textarea
          rows={3}
          maxLength={PLAN_LIMITS.evidenceNote}
          placeholder={text.evidenceNotePlaceholder}
          value={value.note}
          aria-invalid={problems.note ? true : undefined}
          aria-describedby={problems.note ? `${id}-note-error` : undefined}
          onChange={(event) => onChange({ ...value, note: event.target.value })}
        />
      </label>
      {problems.note && (
        <p className="field-error" id={`${id}-note-error`}>
          {problems.note}
        </p>
      )}
      <label>
        {text.evidenceLink}
        <input
          type="text"
          inputMode="url"
          autoComplete="url"
          maxLength={PLAN_LIMITS.url}
          placeholder={text.evidenceLinkPlaceholder}
          value={value.link}
          aria-invalid={problems.link ? true : undefined}
          aria-describedby={problems.link ? `${id}-link-error` : undefined}
          onChange={(event) => onChange({ ...value, link: event.target.value })}
        />
      </label>
      {problems.link && (
        <p className="field-error" id={`${id}-link-error`}>
          {problems.link}
        </p>
      )}
    </fieldset>
  );
}

/**
 * Evidence of a completed session with its own Save, for any week. The link is shown and
 * opened by the learner, never fetched.
 */
export function EvidenceForm({
  session,
  onSaved,
}: {
  session: Session;
  onSaved: (session: Session) => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session: auth, failure } = useLearning();
  const text = copy.plan.session;
  const [value, setValue] = useState(() => evidenceOf(session));
  const [problems, setProblems] = useState<EvidenceProblems>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent) {
    event.preventDefault();
    const checked = checkEvidence(copy, value);
    if ("problems" in checked) {
      setProblems(checked.problems);
      return;
    }
    setProblems({});
    setError("");
    setBusy(true);
    try {
      const saved = await auth.api.sessionEvidence(session.id, checked.evidence);
      setValue(evidenceOf(saved));
      notify(saved.evidenceNote || saved.evidenceLink ? text.evidenceSaved : text.evidenceCleared);
      onSaved(saved);
    } catch (failed) {
      setError(failure(failed));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form evidence-form" onSubmit={save} noValidate>
      <EvidenceFields
        id={`evidence-${session.id}`}
        value={value}
        problems={problems}
        onChange={setValue}
      />
      {session.evidenceLink && (
        <p className="meta evidence-link">
          <a href={session.evidenceLink} target="_blank" rel="noopener noreferrer">
            {session.evidenceLink}
          </a>
        </p>
      )}
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      <div className="actionsrow">
        <button className="btn" type="submit" disabled={busy}>
          {text.evidenceSave}
        </button>
      </div>
    </form>
  );
}
