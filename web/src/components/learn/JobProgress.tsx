import { usePreferences } from "../../lib/preferences";

type Job = {
  state: "queued" | "reading" | "done" | "failed";
  position: number;
  error: string | null;
};

/** Queue position, progress text and a cancel button for a running model task. */
export function JobProgress({
  job,
  text,
  onCancel,
}: {
  job: Job;
  /** What the task does right now, such as "Reading part 1 of 2…". */
  text: string;
  onCancel?: () => void;
}) {
  const { copy } = usePreferences();
  if (job.state === "failed") {
    const errors = copy.model.errors as Record<string, string>;
    return (
      <p className="alert error" role="alert">
        {errors[job.error ?? ""] ?? copy.model.errors.unreadable}
      </p>
    );
  }
  if (job.state === "done") {
    return null;
  }
  return (
    <div className="job-progress" role="status" aria-live="polite">
      <span className="job-spinner" aria-hidden="true" />
      <span>
        {job.state === "queued" && job.position > 0 ? copy.model.queued(job.position) : text}
      </span>
      {onCancel && (
        <button type="button" className="btn edu-small" onClick={onCancel}>
          {copy.model.cancel}
        </button>
      )}
    </div>
  );
}

/** Says honestly whether automatic reading is available. */
export function ModelLine({ status }: { status: { available: boolean; model: string } | null }) {
  const { copy } = usePreferences();
  if (!status) {
    return <p className="hint">{copy.model.checking}</p>;
  }
  if (status.available) {
    return <p className="hint">{copy.model.available(status.model)}</p>;
  }
  return (
    <p className="notice-line" role="note">
      {status.model ? copy.model.unavailable : copy.model.notConfigured}
    </p>
  );
}
