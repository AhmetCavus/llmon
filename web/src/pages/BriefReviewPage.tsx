import { useCallback, useEffect, useState } from "react";
import {
  reviewState,
  toApiError,
  type BriefJob,
  type BriefView,
  type DecisionInput,
  type RequirementInput,
} from "@llmon/shared";
import { confirmAction } from "../components/Dialog";
import { Icon } from "../components/Icon";
import { BriefDialog } from "../components/learn/BriefDialog";
import { JobProgress, ModelLine } from "../components/learn/JobProgress";
import { RequirementReview } from "../components/learn/RequirementReview";
import { RequirementsEditor } from "../components/learn/RequirementsEditor";
import { useLearning } from "../lib/learning";
import { useNotice } from "../lib/notice";
import { usePreferences } from "../lib/preferences";
import { linkHandler, navigate, profilePath, projectPath, useRoute } from "../lib/router";
import { useModelJob } from "../lib/useModelJob";

/**
 * One brief's review: its text, each requirement beside the cited evidence with the
 * learner's decision, the analysis progress, and a line when results may be outdated.
 * Without a model the learner enters requirements by hand and decides the same way.
 */
export function BriefReviewPage({ id }: { id: string }) {
  const { copy } = usePreferences();
  const { notify } = useNotice();
  const { session, model, refresh, failure } = useLearning();
  const route = useRoute();
  const text = copy.review;
  const [view, setView] = useState<BriefView | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [editingBrief, setEditingBrief] = useState(false);

  const load = useCallback(async () => {
    try {
      setView(await session.api.brief(id));
    } catch (failed) {
      if (toApiError(failed).status === 404) {
        setMissing(true);
      } else {
        setError(failure(failed));
      }
    }
  }, [failure, id, session.api]);

  const poll = useCallback((jobId: string) => session.api.briefJob(jobId), [session.api]);
  const cancelJob = useCallback(
    (jobId: string) => session.api.cancelBriefJob(jobId),
    [session.api],
  );
  const onFinished = useCallback(
    (job: BriefJob) => {
      void load();
      void refresh("briefs");
      if (job.state === "done") {
        navigate(projectPath(id), { replace: true });
      }
    },
    [id, load, refresh],
  );
  const task = useModelJob(poll, cancelJob, onFinished);
  const { follow } = task;

  useEffect(() => {
    void load();
  }, [load]);

  // An analysis started elsewhere (adding the brief) arrives as ?job=<id>.
  const startedJob = route.query.get("job");
  useEffect(() => {
    if (!startedJob) {
      return;
    }
    session.api
      .briefJob(startedJob)
      .then(follow)
      .catch(() => navigate(projectPath(id), { replace: true }));
  }, [follow, id, session.api, startedJob]);

  async function analyse() {
    setError("");
    try {
      follow(await session.api.analyseBrief(id));
    } catch (failed) {
      setError(failure(failed));
    }
  }

  async function decide(requirementId: string, input: DecisionInput): Promise<boolean> {
    try {
      const result = await session.api.decide(id, requirementId, input);
      setView((current) => (current ? { ...current, brief: result.brief } : current));
      await refresh("skills", "briefs");
      notify(text.decision.saved);
      return true;
    } catch (failed) {
      setError(failure(failed));
      return false;
    }
  }

  async function saveRequirements(requirements: RequirementInput[]) {
    try {
      const brief = await session.api.saveRequirements(id, requirements);
      setView((current) => (current ? { ...current, brief } : current));
      setEditing(false);
      await refresh("briefs");
      notify(text.requirementsSaved);
    } catch (failed) {
      setError(failure(failed));
    }
  }

  async function remove() {
    if (!view || !confirmAction(copy.briefs.removeConfirm(view.brief.title))) {
      return;
    }
    try {
      await session.api.deleteBrief(id);
      await refresh("briefs");
      notify(copy.briefs.removed);
      navigate(profilePath("projects"));
    } catch (failed) {
      setError(failure(failed));
    }
  }

  const back = (
    <a
      className="back"
      href={profilePath("projects")}
      onClick={linkHandler(profilePath("projects"))}
    >
      <Icon name="back" size={15} /> {text.back}
    </a>
  );
  if (missing) {
    return (
      <>
        {back}
        <p className="surface empty">{text.notFound}</p>
      </>
    );
  }
  if (!view) {
    return (
      <>
        {back}
        <p className="hint">{error || copy.common.loading}</p>
      </>
    );
  }

  const { brief } = view;
  const state = reviewState(brief, view.profileChangedAt);
  const available = Boolean(model?.available);
  const job = task.job;
  const stepText =
    job && job.step <= 1 && !brief.extraction ? copy.model.extracting : copy.model.judging;

  return (
    <>
      {back}
      <div className="work-head">
        <div>
          <span className="tiny">{text.briefHeading}</span>
          <h1>{brief.title}</h1>
          <p>{state.total > 0 ? text.progress(state.decided, state.total) : text.noRequirements}</p>
        </div>
        <div className="actionsrow">
          <button type="button" className="btn" onClick={() => setEditingBrief(true)}>
            {text.editBrief}
          </button>
          <button type="button" className="btn destructive" onClick={remove}>
            {text.deleteBrief}
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={!available || task.running}
            onClick={() => void analyse()}
          >
            {state.matched ? text.reassess : text.analyse}
          </button>
        </div>
      </div>

      {!available && model && (
        <>
          <ModelLine status={model} />
          <p className="hint">{text.manualMode}</p>
        </>
      )}
      {job && <JobProgress job={job} text={stepText} onCancel={() => void task.cancel()} />}
      {error && (
        <p className="alert error" role="alert">
          {error}
        </p>
      )}
      {state.outdated && !task.running && (
        <div className="edu-review-line surface">
          <div>
            <span className="edu-signal" />
            <strong>{text.outdated}</strong>
          </div>
          <button
            type="button"
            className="btn"
            disabled={!available}
            onClick={() => void analyse()}
          >
            {text.reassess}
          </button>
        </div>
      )}
      {state.total > 0 && !state.matched && !task.running && (
        <p className="notice-line">{text.notMatched}</p>
      )}

      <details className="surface brief-text">
        <summary>
          <strong>{text.briefHeading}</strong>
        </summary>
        {brief.url && (
          <p>
            <a href={brief.url} target="_blank" rel="noopener noreferrer nofollow">
              {text.openLink}
            </a>
          </p>
        )}
        <p className="pre">{brief.description}</p>
      </details>

      <section className="surface" aria-labelledby="requirements">
        <div className="part">
          <h2 id="requirements">{text.requirementsHeading}</h2>
          {!editing && (
            <button type="button" className="chip edu-small" onClick={() => setEditing(true)}>
              {text.editRequirements}
            </button>
          )}
        </div>
        {editing ? (
          <RequirementsEditor
            requirements={brief.extraction?.requirements ?? []}
            onSave={saveRequirements}
            onCancel={() => setEditing(false)}
          />
        ) : state.total === 0 ? (
          <p className="empty">{text.noRequirements}</p>
        ) : (
          state.requirements.map((row) => (
            <RequirementReview
              key={row.requirement.id}
              row={row}
              onDecide={(input) => decide(row.requirement.id, input)}
            />
          ))
        )}
      </section>
      {editingBrief && (
        <BriefDialog
          brief={brief}
          onClose={() => setEditingBrief(false)}
          onSaved={() => void load()}
        />
      )}
    </>
  );
}
