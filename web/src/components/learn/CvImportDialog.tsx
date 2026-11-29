import { useCallback, useState } from "react";
import {
  CV_IMPORT_LIMITS,
  isKnownExperience,
  presentSkill,
  suggestionInput,
  type CvImportJob,
  type CvSuggestions,
} from "@llmon/shared";
import { ExtractionError, extractCvText } from "../../lib/cvText";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { usePreferences } from "../../lib/preferences";
import { useModelJob } from "../../lib/useModelJob";
import { Dialog } from "../Dialog";
import { JobProgress, ModelLine } from "./JobProgress";
import { experienceTitle, period } from "./parts";

/**
 * Import skills from a CV: paste text or pick a PDF or Word file (read in the browser),
 * let the model suggest entries in the background, then save only what the learner keeps.
 */
export function CvImportDialog({
  onClose,
  onManual,
}: {
  onClose: () => void;
  /** Opens manual entry instead, when the model is not available. */
  onManual: () => void;
}) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, model, skills, experience, refresh, failure } = useLearning();
  const text = copy.cvImport;
  const [mode, setMode] = useState<"paste" | "file">("paste");
  const [cv, setCv] = useState("");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<CvSuggestions | null>(null);
  const [keepEntries, setKeepEntries] = useState<Set<number>>(new Set());
  const [keepSkills, setKeepSkills] = useState<Set<number>>(new Set());

  const onFinished = useCallback(
    (job: CvImportJob) => {
      if (job.state !== "done" || !job.suggestions) {
        return;
      }
      setSuggestions(job.suggestions);
      setKeepEntries(
        new Set(
          job.suggestions.experience.flatMap((entry, index) =>
            isKnownExperience(entry, experience) ? [] : [index],
          ),
        ),
      );
      setKeepSkills(new Set(job.suggestions.skills.map((_skill, index) => index)));
    },
    [experience],
  );
  const poll = useCallback((id: string) => session.api.cvImportJob(id), [session.api]);
  const cancelJob = useCallback((id: string) => session.api.cancelCvImport(id), [session.api]);
  const task = useModelJob(poll, cancelJob, onFinished);

  async function pick(file: File | undefined) {
    if (!file) {
      return;
    }
    setError("");
    setReading(true);
    try {
      setCv(await extractCvText(file));
    } catch (failed) {
      const problem = failed instanceof ExtractionError ? failed.problem : "noText";
      setCv("");
      setError(
        problem === "tooLarge"
          ? text.fileTooLarge
          : problem === "unsupported"
            ? text.fileType
            : text.noText,
      );
    } finally {
      setReading(false);
    }
  }

  async function start() {
    const trimmed = cv.trim();
    if (trimmed.length < CV_IMPORT_LIMITS.minText) {
      setError(text.tooShort);
      return;
    }
    if (trimmed.length > CV_IMPORT_LIMITS.text) {
      setError(text.tooLong);
      return;
    }
    setError("");
    try {
      task.follow(await session.api.startCvImport(trimmed));
    } catch (failed) {
      setError(failure(failed));
    }
  }

  async function save() {
    if (!suggestions) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await session.api.applyCvImport({
        experience: suggestions.experience
          .filter((_entry, index) => keepEntries.has(index))
          .map(suggestionInput),
        skills: suggestions.skills
          .filter((_skill, index) => keepSkills.has(index))
          .map((skill) => ({ name: skill.name })),
      });
      await refresh();
      notify(text.saved(result.experience, result.added + result.updated));
      onClose();
    } catch (failed) {
      setError(failure(failed));
      setBusy(false);
    }
  }

  const toggle = (set: Set<number>, index: number, update: (next: Set<number>) => void) => {
    const next = new Set(set);
    if (next.has(index)) {
      next.delete(index);
    } else {
      next.add(index);
    }
    update(next);
  };

  const close = () => {
    // Leaving the review saves nothing; a running import is cancelled.
    void task.cancel();
    onClose();
  };

  if (suggestions) {
    const nothing = suggestions.experience.length === 0 && suggestions.skills.length === 0;
    return (
      <Dialog title={text.reviewTitle} onClose={close} wide>
        <p>{text.reviewLead}</p>
        <p className="hint">{copy.model.suggestionsNote}</p>
        {nothing && <p className="notice-line">{text.nothingFound}</p>}
        {suggestions.experience.length > 0 && (
          <fieldset className="checklist">
            <legend>{text.experienceHeading}</legend>
            {suggestions.experience.map((entry, index) => (
              <label key={index} className="checkrow suggestion">
                <input
                  type="checkbox"
                  checked={keepEntries.has(index)}
                  onChange={() => toggle(keepEntries, index, setKeepEntries)}
                />
                <span>
                  <strong>{experienceTitle(entry)}</strong>
                  <small className="hint"> {period(copy, entry)}</small>
                  {isKnownExperience(entry, experience) && (
                    <span className="tag warn">{text.knownEntry}</span>
                  )}
                  {entry.skills.length > 0 && (
                    <small className="hint">{entry.skills.join(", ")}</small>
                  )}
                  {entry.quote && (
                    <q className="cv-quote" title={text.fromCv}>
                      {entry.quote}
                    </q>
                  )}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {suggestions.skills.length > 0 && (
          <fieldset className="checklist chips">
            <legend>{text.skillsHeading}</legend>
            {suggestions.skills.map((skill, index) => (
              <label key={skill.name} className="checkrow">
                <input
                  type="checkbox"
                  checked={keepSkills.has(index)}
                  onChange={() => toggle(keepSkills, index, setKeepSkills)}
                />
                <span>
                  {skill.name}
                  {presentSkill(skill, skills) && (
                    <span className="tag good">{text.alreadyPresent}</span>
                  )}
                </span>
              </label>
            ))}
          </fieldset>
        )}
        {error && (
          <p className="alert error" role="alert">
            {error}
          </p>
        )}
        <footer className="actionsrow">
          <button
            className="btn primary"
            type="button"
            onClick={save}
            disabled={busy || (keepEntries.size === 0 && keepSkills.size === 0)}
          >
            {text.save}
          </button>
          <button className="btn" type="button" onClick={close} disabled={busy}>
            {copy.common.cancel}
          </button>
          <span className="hint">{text.selected(keepEntries.size + keepSkills.size)}</span>
        </footer>
      </Dialog>
    );
  }

  const available = Boolean(model?.available);
  return (
    <Dialog title={text.title} onClose={close} wide>
      <p>{text.lead}</p>
      <ModelLine status={model} />
      {task.job ? (
        <div className="stack">
          <JobProgress
            job={task.job}
            text={`${
              task.job.parts > 1
                ? copy.model.readingPart(task.job.part, task.job.parts)
                : copy.model.reading
            } ${copy.model.found(task.job.found)}`}
            onCancel={() => void task.cancel()}
          />
          {task.job.state === "failed" && (
            <div className="actionsrow">
              <button className="btn" type="button" onClick={() => void start()}>
                {copy.common.retry}
              </button>
              <button className="btn" type="button" onClick={onManual}>
                {text.manualInstead}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="form">
          <div className="tabs edu-tabs" role="group">
            {(["paste", "file"] as const).map((option) => (
              <button
                key={option}
                type="button"
                className="chip"
                aria-pressed={mode === option}
                onClick={() => setMode(option)}
              >
                {text[option]}
              </button>
            ))}
          </div>
          {mode === "file" && (
            <label>
              {text.file}
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => void pick(event.target.files?.[0])}
              />
              <small className="hint">{reading ? text.readingFile : text.fileHint}</small>
            </label>
          )}
          <label>
            {text.textLabel}
            <textarea
              rows={mode === "paste" ? 10 : 5}
              value={cv}
              placeholder={text.textPlaceholder}
              onChange={(event) => setCv(event.target.value)}
            />
            <small className="hint">{text.characters(cv.trim().length)}</small>
          </label>
          {error && (
            <p className="alert error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <button
              className="btn primary"
              type="button"
              onClick={() => void start()}
              disabled={!available || reading || !cv.trim()}
            >
              {text.start}
            </button>
            <button className="btn" type="button" onClick={onManual}>
              {text.manualInstead}
            </button>
          </footer>
        </div>
      )}
    </Dialog>
  );
}
