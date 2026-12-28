import { Fragment, useCallback, useEffect, useId, useState, type FormEvent } from "react";
import {
  filterSkills,
  fitSteps,
  LEARNING_STYLES,
  PLAN_LIMITS,
  toApiError,
  weeksLeft,
  type LearningStyle,
  type PlanDraft,
  type PlanJob,
  type PlanPreview,
  type SessionPriority,
  type Skill,
} from "@llmon/shared";
import { useAssistant, useAssistantPage } from "../../lib/assistant";
import { useLearning } from "../../lib/learning";
import { useNotice } from "../../lib/notice";
import { dayShort, durationText, strategyTag } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { readStored, writeStored } from "../../lib/storage";
import { useModelJob } from "../../lib/useModelJob";
import { confirmAction, Dialog, DialogAction } from "../Dialog";
import { Icon } from "../Icon";
import { GoalDot } from "../learn/GoalTag";
import { JobProgress } from "../learn/JobProgress";
import { SessionDetail } from "./SessionDetail";
import {
  checkWording,
  SessionWordingFields,
  type WordingProblems,
  type WordingValue,
} from "./SessionWordingFields";

const STYLE_KEY = "llmon.plan.style";
const SETUP_KEY = "llmon.plan.setup";

/** The style remembered in this browser, when it is still a known one. */
function storedStyle(): LearningStyle {
  const value = readStored(STYLE_KEY);
  return (LEARNING_STYLES as readonly string[]).includes(value ?? "")
    ? (value as LearningStyle)
    : "mixed";
}

type Choice = "keep" | "dismiss";

/**
 * The learner's changes to one preview: the possibly reworded sessions and the indexes of the
 * removed ones. Removed sessions stay in `drafts`, so a revision pairs wording with slots by
 * index as before. A new preview starts without changes.
 */
type PreviewEdits = { preview: PlanPreview; drafts: PlanDraft[]; removed: number[] };

/** The session being edited in the preview, until Done or Cancel. */
type EditingDraft = {
  preview: PlanPreview;
  index: number;
  value: WordingValue;
  priority: SessionPriority;
  problems: WordingProblems;
};

const wordingOf = ({ title, outcome, steps, deliverable, doneWhen }: PlanDraft): WordingValue => ({
  title,
  outcome,
  steps,
  deliverable,
  doneWhen,
});

/** The goal's strategic goal in one line: kind, certifications, date and weeks left. */
function StrategyLine({ goal, today }: { goal: Skill | undefined; today: string }) {
  const { copy, locale } = usePreferences();
  const text = copy.plan.builder;
  const strategy = goal?.strategy;
  if (!strategy) {
    return <p className="hint strategy-line">{text.strategyNone}</p>;
  }
  const left = weeksLeft(strategy.targetDate, today);
  return (
    <p className="strategy-line">
      <span className="tiny">{text.strategy}</span>{" "}
      <strong>{strategyTag(copy, locale, strategy)}</strong>
      {strategy.certifications.map(({ name, url }) => (
        <Fragment key={name}>
          {" · "}
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer">
              {name}
            </a>
          ) : (
            name
          )}
        </Fragment>
      ))}
      {strategy.description && <> · {strategy.description}</>}
      {left !== null && <> · {text.weeksLeft(left)}</>}
    </p>
  );
}

/**
 * Build a plan for a learning goal: choose the goal and this week's minutes, follow the model
 * task (or get the template plan at once), then review the placed sessions and the unverified
 * suggestions. Nothing is saved until "Add to week"; closing the dialog discards the preview.
 * The optional week aim, style and setup go to the model with this request only; style and
 * setup are remembered in this browser, the aim starts empty each time.
 *
 * A preview states the week's goal toward the goal's strategic goal and can be revised from
 * the learner's feedback, typed here or told to the assistant, which opens inside the dialog
 * and asks whether the plan fits. Feedback goes to the model only.
 */
export function PlanBuilderDialog({ skillId, onClose }: { skillId?: string; onClose: () => void }) {
  const { copy, locale } = usePreferences();
  const { notify } = useNotice();
  const { session, skills, model, today, now, refresh, failure } = useLearning();
  const text = copy.plan.builder;
  const goals = filterSkills(skills, "learning", locale);
  const formId = useId();
  const [goalId, setGoalId] = useState(skillId ?? goals[0]?.id ?? "");
  const [minutes, setMinutes] = useState(180);
  const [aim, setAim] = useState("");
  const [style, setStyle] = useState<LearningStyle>(storedStyle);
  const [setup, setSetup] = useState(() => readStored(SETUP_KEY) ?? "");
  const [preview, setPreview] = useState<PlanPreview | null>(null);
  const [choices, setChoices] = useState<Record<number, Choice>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revising, setRevising] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [edits, setEdits] = useState<PreviewEdits | null>(null);
  const [editingState, setEditing] = useState<EditingDraft | null>(null);
  const assistant = useAssistant();
  const shown: PreviewEdits | null = preview
    ? edits?.preview === preview
      ? edits
      : { preview, drafts: preview.sessions, removed: [] }
    : null;
  const drafts = shown?.drafts ?? [];
  const removed = shown?.removed ?? [];
  const editing = editingState?.preview === preview ? editingState : null;
  const kept = drafts.filter((_, index) => !removed.includes(index));
  const goal = skills.find((skill) => skill.id === (preview?.skillId ?? goalId));

  const onFinished = useCallback((job: PlanJob) => {
    if (job.state === "done" && job.preview) {
      const next = job.preview;
      // A revision without a new suggestion keeps the one shown before.
      setPreview((current) => ({
        ...next,
        suggestedCertification:
          next.suggestedCertification || current?.suggestedCertification || "",
      }));
      setChoices({});
      setFeedback("");
    }
    setRevising(false);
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
    writeStored(STYLE_KEY, style === "mixed" ? null : style);
    writeStored(SETUP_KEY, setup.trim() || null);
    try {
      const started = await session.api.previewPlan({
        skillId: goalId,
        minutes,
        today,
        now,
        locale,
        template,
        aim,
        style,
        setup,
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

  /** A new preview in place of the one on screen, from what the learner says does not fit. */
  async function revise(said: string) {
    const current = preview;
    const wanted = said.trim().slice(0, PLAN_LIMITS.feedback);
    if (!current || !wanted || task.running) {
      return;
    }
    if (editing) {
      setError(text.editInvalid);
      return;
    }
    // A revision keeps the session count, so removed sessions come back; ask first.
    const isRestoringRemoved = removed.length > 0;
    if (isRestoringRemoved && !confirmAction(text.reviseRestores(removed.length))) {
      return;
    }
    setBusy(true);
    setError("");
    task.reset();
    try {
      const started = await session.api.previewPlan({
        skillId: current.skillId,
        minutes: current.minutes,
        today,
        now,
        locale,
        aim,
        style,
        setup,
        revision: {
          feedback: wanted,
          weekGoal: current.weekGoal,
          // The wording on screen, hand edits and removed sessions included.
          sessions: drafts.map(wordingOf),
        },
      });
      if (started.preview) {
        setPreview(started.preview);
        setChoices({});
      } else if (started.job) {
        setRevising(true);
        task.follow(started.job);
      }
    } catch (failure_) {
      setError(
        toApiError(failure_).code === "model_unavailable"
          ? text.revisionUnavailable
          : failure(failure_),
      );
    } finally {
      setBusy(false);
    }
  }

  /** Stores the suggested certification as the goal's own; the preview stays as it is. */
  async function adoptCertification(name: string) {
    if (!goal?.strategy) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const {
        id: _id,
        key: _key,
        sources: _sources,
        createdAt: _c,
        updatedAt: _u,
        ...fields
      } = goal;
      await session.api.updateSkill(goal.id, {
        ...fields,
        strategy: { ...goal.strategy, certifications: [{ name, url: "" }] },
      });
      await refresh("skills");
      notify(text.certificationAdopted(name));
    } catch (failure_) {
      setError(failure(failure_));
    } finally {
      setBusy(false);
    }
  }

  // The assistant may revise the preview on screen, and sees it while it can.
  const canRevise = Boolean(preview && !preview.full && !task.running && !busy);
  useAssistantPage({
    services: canRevise ? { revise_plan: (said: string) => void revise(said) } : {},
    plan:
      preview && goal
        ? {
            goal: goal.name,
            weekGoal: preview.weekGoal,
            strategy: goal.strategy,
            sessions: kept.map((draft) => ({
              title: draft.title,
              minutes: draft.minutes,
              deliverable: draft.deliverable,
            })),
          }
        : null,
  });

  // Each new preview: the assistant opens inside the builder and asks whether it fits.
  const ask = assistant.ask;
  const question = copy.assistant.askPlan;
  useEffect(() => {
    if (preview && !preview.full) {
      ask(question);
    }
  }, [preview, ask, question]);

  /** Changes the learner's edits of the preview on screen. */
  function changeDrafts(change: Partial<Omit<PreviewEdits, "preview">>) {
    if (shown) {
      setEdits({ ...shown, ...change });
    }
  }

  function startEditing(index: number) {
    const draft = drafts[index];
    if (!preview || !draft) {
      return;
    }
    setError("");
    setEditing({ preview, index, value: wordingOf(draft), priority: draft.priority, problems: {} });
  }

  /** Done: the edited wording replaces the draft's, or the fields say what is wrong. */
  function finishEditing() {
    if (!editing) {
      return;
    }
    const draft = drafts[editing.index]!;
    const checked = checkWording(copy, editing.value, draft.minutes);
    if ("problems" in checked) {
      setEditing({ ...editing, problems: checked.problems });
      return;
    }
    const reworded = { ...draft, ...checked.wording, priority: editing.priority };
    changeDrafts({ drafts: drafts.map((entry, at) => (at === editing.index ? reworded : entry)) });
    setEditing(null);
  }

  async function apply() {
    if (!preview || kept.length === 0) {
      return;
    }
    if (editing) {
      setError(text.editInvalid);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await session.api.applyPlan({
        today,
        skillId: preview.skillId,
        source: preview.source,
        sessions: kept.map((draft) => ({ ...draft, steps: fitSteps(draft.steps, draft.minutes) })),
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
    setRevising(false);
    task.reset();
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void start(false);
  };

  if (preview?.full) {
    return (
      <Dialog
        title={text.fullTitle}
        onClose={onClose}
        actions={<DialogAction icon="back" label={text.adjust} tone="primary" onClick={adjust} />}
      >
        <p>{text.fullText}</p>
      </Dialog>
    );
  }

  if (preview) {
    const level = goal ? copy.skillProfile.levels[goal.level] : "";
    const target = goal ? copy.skillProfile.levels[goal.target] : "";
    return (
      <Dialog
        title={text.reviewTitle}
        onClose={onClose}
        wide
        assistant
        actions={
          <>
            <DialogAction icon="back" label={text.adjust} onClick={adjust} disabled={busy} />
            <DialogAction
              icon="check"
              label={text.addToWeek}
              tone="primary"
              onClick={() => void apply()}
              disabled={busy || task.running || kept.length === 0 || Boolean(editing)}
            />
          </>
        }
        error={error}
      >
        <div className={`stack plan-preview ${revising ? "is-revising" : ""}`}>
          <p>
            {goal && <GoalDot color={goal.color} />}
            <strong>{goal?.name}</strong> · {text.levels(level, target)} ·{" "}
            {durationText(copy, preview.minutes)}
          </p>
          <StrategyLine goal={goal} today={today} />
          {preview.weekGoal && (
            <div className="week-goal">
              <span className="tiny">{text.weekGoal}</span>
              <strong>{preview.weekGoal}</strong>
            </div>
          )}
          {preview.suggestedCertification && !goal?.strategy?.certifications.length && (
            <div className="evidence suggestion-card certification-suggestion">
              <span className="tiny">{text.suggestedCertification}</span>
              <h3>
                {preview.suggestedCertification}
                <span className="edu-tag review">{text.unverified}</span>
              </h3>
              <div className="actionsrow">
                <button
                  type="button"
                  className="btn edu-small"
                  disabled={busy}
                  onClick={() => void adoptCertification(preview.suggestedCertification)}
                >
                  {text.useCertification}
                </button>
              </div>
            </div>
          )}
          {revising && task.job && (
            <JobProgress job={task.job} text={text.revising} onCancel={() => void task.cancel()} />
          )}
          {!revising && task.job?.state === "failed" && (
            <JobProgress job={task.job} text={text.revising} />
          )}
          {preview.reason && <p className="notice-line">{text.reasons[preview.reason]}</p>}
          {drafts.map((draft, index) => {
            const isRemoved = removed.includes(index);
            if (isRemoved) {
              return (
                <div className="draft-removed" key={index}>
                  <span>{text.removed(draft.title)}</span>
                  <button
                    type="button"
                    className="btn edu-small"
                    onClick={() => changeDrafts({ removed: removed.filter((at) => at !== index) })}
                  >
                    {text.undo}
                  </button>
                </div>
              );
            }
            const isEdited = editing?.index === index;
            if (isEdited) {
              return (
                <div className="evidence draft-editing" key={index}>
                  <span className="tiny">
                    {dayShort(locale, draft.date)} · {draft.start} ·{" "}
                    {durationText(copy, draft.minutes)}
                  </span>
                  <SessionWordingFields
                    id={`draft-${index}`}
                    value={editing.value}
                    minutes={draft.minutes}
                    problems={editing.problems}
                    onChange={(value) => setEditing({ ...editing, value, problems: {} })}
                    priority={{
                      value: editing.priority,
                      onChange: (priority) => setEditing({ ...editing, priority }),
                    }}
                  />
                  <div className="actionsrow">
                    <button type="button" className="btn edu-small" onClick={finishEditing}>
                      {copy.plan.wording.done}
                    </button>
                    <button
                      type="button"
                      className="btn edu-small"
                      onClick={() => setEditing(null)}
                    >
                      {copy.common.cancel}
                    </button>
                  </div>
                </div>
              );
            }
            return (
              <div className="evidence" key={index}>
                <span className="tiny">
                  {dayShort(locale, draft.date)} · {draft.start} ·{" "}
                  {durationText(copy, draft.minutes)}
                </span>
                <h3>{draft.title}</h3>
                {draft.outcome && <p>{draft.outcome}</p>}
                <SessionDetail
                  steps={draft.steps}
                  deliverable={draft.deliverable}
                  doneWhen={draft.doneWhen}
                  resources={preview.resources.filter((entry) =>
                    draft.resourceUrls.includes(entry.url),
                  )}
                />
                <div className="draft-tools">
                  <span className={`edu-tag ${draft.priority === "high" ? "review" : ""}`}>
                    {copy.plan.priorityTag(copy.plan.priorities[draft.priority])}
                  </span>
                  <button
                    type="button"
                    className="btn edu-small"
                    aria-label={`${text.edit}: ${draft.title}`}
                    disabled={Boolean(editing) || task.running}
                    onClick={() => startEditing(index)}
                  >
                    <Icon name="edit" size={16} />
                    {text.edit}
                  </button>
                  <button
                    type="button"
                    className="btn edu-small"
                    aria-label={`${text.remove}: ${draft.title}`}
                    disabled={Boolean(editing) || task.running}
                    onClick={() => changeDrafts({ removed: [...removed, index] })}
                  >
                    <Icon name="trash" size={16} />
                    {text.remove}
                  </button>
                </div>
              </div>
            );
          })}
          {kept.length === 0 && drafts.length > 0 && (
            <p className="notice-line" role="status">
              {text.noneLeft}
            </p>
          )}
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
          <form
            className="form plan-revise"
            onSubmit={(event) => {
              event.preventDefault();
              void revise(feedback);
            }}
          >
            <label>
              {text.revise}
              <textarea
                rows={2}
                maxLength={PLAN_LIMITS.feedback}
                value={feedback}
                placeholder={text.revisePlaceholder}
                onChange={(event) => setFeedback(event.target.value)}
                disabled={task.running}
              />
            </label>
            <div className="actionsrow">
              <button
                type="submit"
                className="btn tertiary"
                disabled={!feedback.trim() || !canRevise}
              >
                {text.reviseAction}
              </button>
            </div>
          </form>
        </div>
      </Dialog>
    );
  }

  const modelAvailable = model?.available ?? false;
  return (
    <Dialog
      title={text.title}
      onClose={onClose}
      actions={
        !task.running && (
          <DialogAction
            icon="arrow"
            label={text.preview}
            tone="primary"
            form={formId}
            disabled={busy || !goalId}
          />
        )
      }
      error={error}
    >
      <form id={formId} className="form" onSubmit={submit}>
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
        <StrategyLine goal={goal} today={today} />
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
        <label>
          {text.aim}
          <input
            maxLength={PLAN_LIMITS.aim}
            value={aim}
            placeholder={text.aimPlaceholder}
            onChange={(event) => setAim(event.target.value)}
            disabled={task.running}
          />
        </label>
        <div className="dual">
          <label>
            {text.style}
            <select
              value={style}
              onChange={(event) => setStyle(event.target.value as LearningStyle)}
              disabled={task.running}
            >
              {LEARNING_STYLES.map((entry) => (
                <option key={entry} value={entry}>
                  {text.styles[entry]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {text.setup}
            <input
              maxLength={PLAN_LIMITS.setup}
              value={setup}
              placeholder={text.setupPlaceholder}
              onChange={(event) => setSetup(event.target.value)}
              disabled={task.running}
            />
          </label>
        </div>
        <small className="hint">{text.answersNote}</small>
        <p className="hint">{modelAvailable ? text.modelNote : text.noModelNote}</p>
        {task.job && (
          <JobProgress
            job={task.job}
            text={task.job.part === 2 ? text.improving : text.working}
            onCancel={() => void task.cancel()}
          />
        )}
        {failed && !task.running && (
          <div className="actionsrow">
            <button className="btn" type="button" onClick={() => void start(true)} disabled={busy}>
              {text.useTemplate}
            </button>
          </div>
        )}
      </form>
    </Dialog>
  );
}
