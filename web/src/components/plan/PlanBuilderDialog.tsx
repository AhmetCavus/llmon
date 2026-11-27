import { useCallback, useState, type FormEvent } from "react";
import { filterSkills, PLAN_LIMITS, type PlanJob, type PlanPreview } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { dayShort, durationText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { useModelJob } from "../../lib/useModelJob";
import { Dialog } from "../Dialog";
import { JobProgress } from "../learn/JobProgress";

type Choice = "keep" | "dismiss";

/**
 * Build a plan for a learning goal: choose the goal and this week's minutes, follow the model
 * task (or get the template plan at once), then review the placed sessions and the unverified
 * suggestions. Nothing is saved until "Add to week"; closing the dialog discards the preview.
 */
export function PlanBuilderDialog({ skillId, onClose }: { skillId?: string; onClose: () => void }) {
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const { session, skills, model, today, now, refresh, failure } = useLearning();
  const text = copy.plan.builder;
  const goals = filterSkills(skills, "learning", locale);
  const [goalId, setGoalId] = useState(skillId ?? goals[0]?.id ?? "");
  const [minutes, setMinutes] = useState(180);
  const [preview, setPreview] = useState<PlanPreview | null>(null);
  const [choices, setChoices] = useState<Record<number, Choice>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const goal = skills.find((skill) => skill.id === (preview?.skillId ?? goalId));

  const onFinished = useCallback((job: PlanJob) => {
    if (job.state === "done" && job.preview) {
      setPreview(job.preview);
      setChoices({});
    }
  }, []);
  const poll = useCallback((id: string) => session.api.planJob(id), [session]);
  const cancelJob = useCallback((id: string) => session.api.cancelPlanJob(id), [session]);
  const task = useModelJob(poll, cancelJob, onFinished);
  const failed = task.job?.state === "failed";

  async function start(template: boolean) {
    setBusy(true);
    setError("");
    setPreview(null);
    task.reset();
    try {
      const started = await session.api.previewPlan({
        skillId: goalId,
        minutes,
        today,
        now,
        locale,
        template,
      });
      if (started.preview) {
        setPreview(started.preview);
        setChoices({});
      } else if (started.job) {
        task.follow(started.job);
      }
    } catch (failure_) {
      setError(failure(failure_));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    if (!preview) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await session.api.applyPlan({
        today,
        skillId: preview.skillId,
        source: preview.source,
        sessions: preview.sessions,
        resources: preview.resources.filter((_, index) => choices[index] === "keep"),
      });
      await refresh("sessions", "resources");
      notify(text.added(result.sessions));
      onClose();
    } catch (failure_) {
      setError(failure(failure_));
      setBusy(false);
    }
  }

  function adjust() {
    setPreview(null);
    setError("");
    task.reset();
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void start(false);
  };

  const errorLine = error && (
    <p className="alert error" role="alert">
      {error}
    </p>
  );

  if (preview?.full) {
    return (
      <Dialog title={text.fullTitle} onClose={onClose}>
        <div className="stack">
          <p>{text.fullText}</p>
          <div className="actionsrow">
            <button type="button" className="btn primary" onClick={adjust}>
              {text.adjust}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }

  if (preview) {
    const level = goal ? copy.skillProfile.levels[goal.level] : "";
    const target = goal ? copy.skillProfile.levels[goal.target] : "";
    return (
      <Dialog title={text.reviewTitle} onClose={onClose} wide>
        <div className="stack plan-preview">
          <p>
            <strong>{goal?.name}</strong> · {text.levels(level, target)} ·{" "}
            {durationText(copy, preview.minutes)}
          </p>
          {preview.reason && <p className="notice-line">{text.reasons[preview.reason]}</p>}
          {preview.sessions.map((draft, index) => (
            <div className="evidence" key={index}>
              <span className="tiny">
                {dayShort(locale, draft.date)} · {draft.start} · {durationText(copy, draft.minutes)}
              </span>
              <h3>{draft.title}</h3>
              {draft.outcome && <p>{draft.outcome}</p>}
              <span className={`edu-tag ${draft.priority === "high" ? "review" : ""}`}>
                {copy.plan.priorityTag(copy.plan.priorities[draft.priority])}
              </span>
            </div>
          ))}
          {preview.resources.length > 0 && (
            <section aria-labelledby="plan-suggestions">
              <h3 id="plan-suggestions">{text.suggestionsTitle}</h3>
              <p className="hint">{text.unverifiedNote}</p>
              {preview.resources.map((suggestion, index) => {
                const choice = choices[index];
                const choose = (next: Choice) =>
                  setChoices((current) => ({ ...current, [index]: next }));
                return (
                  <article className="evidence suggestion-card" key={suggestion.url}>
                    <span className="tiny">
                      {text.kinds[suggestion.kind]} · {suggestion.provider}
                    </span>
                    <h3>
                      {suggestion.title}
                      <span className="edu-tag review">{text.unverified}</span>
                    </h3>
                    <p>{suggestion.why}</p>
                    <div className="actionsrow">
                      <a
                        className="btn edu-small"
                        href={suggestion.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {copy.plan.openLink} ↗
                      </a>
                      <button
                        type="button"
                        className={`chip edu-small ${choice === "keep" ? "on" : ""}`}
                        aria-pressed={choice === "keep"}
                        onClick={() => choose("keep")}
                      >
                        {choice === "keep" ? text.kept : text.keep}
                      </button>
                      <button
                        type="button"
                        className={`chip edu-small ${choice === "dismiss" ? "on" : ""}`}
                        aria-pressed={choice === "dismiss"}
                        onClick={() => choose("dismiss")}
                      >
                        {choice === "dismiss" ? text.dismissed : text.dismiss}
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
          {errorLine}
          <div className="actionsrow">
            <button type="button" className="btn primary" onClick={apply} disabled={busy}>
              {text.addToWeek}
            </button>
            <button type="button" className="btn" onClick={adjust} disabled={busy}>
              {text.adjust}
            </button>
          </div>
        </div>
      </Dialog>
    );
  }

  const modelAvailable = model?.available ?? false;
  return (
    <Dialog title={text.title} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label>
          {text.goal}
          <select
            required
            value={goalId}
            onChange={(event) => setGoalId(event.target.value)}
            disabled={task.running}
          >
            {goals.map((skill) => (
              <option key={skill.id} value={skill.id}>
                {text.goalOption(skill.name, copy.skillProfile.levels[skill.target])}
              </option>
            ))}
          </select>
        </label>
        <label>
          {text.minutes}
          <input
            type="number"
            required
            min={PLAN_LIMITS.minBudget}
            max={PLAN_LIMITS.maxBudget}
            step={PLAN_LIMITS.budgetStep}
            value={minutes}
            onChange={(event) => setMinutes(Number(event.target.value))}
            disabled={task.running}
          />
          <small className="hint">{text.minutesHint}</small>
        </label>
        <p className="hint">{modelAvailable ? text.modelNote : text.noModelNote}</p>
        {task.job && (
          <JobProgress job={task.job} text={text.working} onCancel={() => void task.cancel()} />
        )}
        {errorLine}
        <footer className="actionsrow">
          {!task.running && (
            <button className="btn primary" type="submit" disabled={busy || !goalId}>
              {text.preview}
            </button>
          )}
          {failed && (
            <button className="btn" type="button" onClick={() => void start(true)} disabled={busy}>
              {text.useTemplate}
            </button>
          )}
          <button className="btn" type="button" onClick={onClose}>
            {copy.common.cancel}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
