import {
  fitSteps,
  PLAN_LIMITS,
  SESSION_PRIORITIES,
  sessionWordingSchema,
  type Copy,
  type PlanStep,
  type SessionPriority,
  type SessionWording,
} from "@llmon/shared";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";

/** A session's wording as the learner edits it: the plan preview and the session dialog. */
export type WordingValue = SessionWording;

export type WordingProblems = Partial<
  Record<"title" | "outcome" | "deliverable" | "doneWhen" | "steps", string>
> & { stepTexts?: Record<number, string> };

/** A new step starts short; `fitSteps` scales it with the others when the session is saved. */
const NEW_STEP_MINUTES = 10;

/** The wording of a session, or what is wrong with it, named per field. */
export function checkWording(
  copy: Copy,
  value: WordingValue,
  minutes: number,
): { wording: SessionWording } | { problems: WordingProblems } {
  const text = copy.plan.wording;
  const parsed = sessionWordingSchema.safeParse(value);
  if (parsed.success) {
    const fitted = fitSteps(parsed.data.steps, minutes);
    const isTooShortForSteps = parsed.data.steps.length > 0 && fitted.length < PLAN_LIMITS.minSteps;
    return isTooShortForSteps
      ? { problems: { steps: text.tooShortForSteps } }
      : { wording: parsed.data };
  }
  const problems: WordingProblems = {};
  const limits = {
    title: PLAN_LIMITS.title,
    outcome: PLAN_LIMITS.outcome,
    deliverable: PLAN_LIMITS.deliverable,
    doneWhen: PLAN_LIMITS.doneWhen,
  } as const;
  for (const issue of parsed.error.issues) {
    const [field, index] = issue.path;
    if (field === "steps" && typeof index === "number") {
      problems.stepTexts = {
        ...problems.stepTexts,
        [index]:
          issue.message === "required" ? text.stepRequired : text.tooLong(PLAN_LIMITS.stepText),
      };
    } else if (field === "steps") {
      problems.steps = text.stepCount;
    } else if (field === "title" && issue.message === "required") {
      problems.title = text.required;
    } else if (typeof field === "string" && field in limits) {
      problems[field as keyof typeof limits] = text.tooLong(limits[field as keyof typeof limits]);
    }
  }
  return { problems };
}

export const sameWording = (a: WordingValue, b: WordingValue) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * The title, outcome, steps, result and done-when check of one session, without a form of its
 * own. Steps are rows of text and minutes that can be added, removed and moved with buttons, so
 * they work with a keyboard. The minutes are shown against the session's, with the fitted
 * result that will be saved. The preview passes `priority`; the session dialog has its own.
 */
export function SessionWordingFields({
  id,
  value,
  minutes,
  problems,
  onChange,
  priority,
}: {
  id: string;
  value: WordingValue;
  /** The session's duration, which the steps are fitted to. */
  minutes: number;
  problems: WordingProblems;
  onChange: (value: WordingValue) => void;
  priority?: { value: SessionPriority; onChange: (value: SessionPriority) => void };
}) {
  const { copy } = usePreferences();
  const text = copy.plan.wording;
  const labels = copy.plan.session;
  const set = <K extends keyof WordingValue>(key: K, next: WordingValue[K]) =>
    onChange({ ...value, [key]: next });
  const setSteps = (steps: PlanStep[]) => set("steps", steps);
  const changeStep = (index: number, change: Partial<PlanStep>) =>
    setSteps(value.steps.map((step, at) => (at === index ? { ...step, ...change } : step)));
  const moveStep = (index: number, by: -1 | 1) => {
    const steps = [...value.steps];
    const [moved] = steps.splice(index, 1);
    steps.splice(index + by, 0, moved!);
    setSteps(steps);
  };
  const sum = value.steps.reduce((total, step) => total + (Number(step.minutes) || 0), 0);
  const fitted = fitSteps(value.steps, minutes);
  const isFittedDifferent =
    value.steps.length > 0 &&
    fitted.map((step) => step.minutes).join() !== value.steps.map((step) => step.minutes).join();
  const field = (name: keyof WordingProblems) =>
    problems[name]
      ? { "aria-invalid": true as const, "aria-describedby": `${id}-${name}-error` }
      : {};
  const error = (name: Exclude<keyof WordingProblems, "stepTexts">) =>
    problems[name] && (
      <p className="field-error" id={`${id}-${name}-error`}>
        {problems[name]}
      </p>
    );

  return (
    <div className="form wording-fields">
      <label>
        {labels.name}
        <input
          required
          maxLength={PLAN_LIMITS.title}
          value={value.title}
          onChange={(event) => set("title", event.target.value)}
          {...field("title")}
        />
      </label>
      {error("title")}
      <label>
        {labels.outcome}
        <input
          maxLength={PLAN_LIMITS.outcome}
          value={value.outcome}
          onChange={(event) => set("outcome", event.target.value)}
          {...field("outcome")}
        />
      </label>
      {error("outcome")}
      {priority && (
        <label>
          {labels.priority}
          <select
            value={priority.value}
            onChange={(event) => priority.onChange(event.target.value as SessionPriority)}
          >
            {SESSION_PRIORITIES.map((option) => (
              <option key={option} value={option}>
                {copy.plan.priorities[option]}
              </option>
            ))}
          </select>
        </label>
      )}
      <fieldset className="wording-steps" aria-describedby={`${id}-steps-hint`}>
        <legend>{labels.steps}</legend>
        <p className="hint" id={`${id}-steps-hint`}>
          {text.stepsHint}
        </p>
        {value.steps.map((step, index) => {
          const number = index + 1;
          const stepProblem = problems.stepTexts?.[index];
          return (
            <div className="wording-step" key={index}>
              <input
                aria-label={text.step(number)}
                maxLength={PLAN_LIMITS.stepText}
                value={step.text}
                onChange={(event) => changeStep(index, { text: event.target.value })}
                aria-invalid={stepProblem ? true : undefined}
                aria-describedby={stepProblem ? `${id}-step-${index}-error` : undefined}
              />
              <input
                type="number"
                className="wording-step-minutes"
                aria-label={text.stepMinutes(number)}
                min={PLAN_LIMITS.minStepMinutes}
                max={PLAN_LIMITS.maxMinutes}
                step={5}
                value={step.minutes}
                onChange={(event) => changeStep(index, { minutes: Number(event.target.value) })}
              />
              <span className="wording-step-tools">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={text.moveUp(number)}
                  title={text.moveUp(number)}
                  disabled={index === 0}
                  onClick={() => moveStep(index, -1)}
                >
                  <Icon name="up" size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={text.moveDown(number)}
                  title={text.moveDown(number)}
                  disabled={index === value.steps.length - 1}
                  onClick={() => moveStep(index, 1)}
                >
                  <Icon name="down" size={16} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={text.removeStep(number)}
                  title={text.removeStep(number)}
                  onClick={() => setSteps(value.steps.filter((_, at) => at !== index))}
                >
                  <Icon name="trash" size={16} />
                </button>
              </span>
              {stepProblem && (
                <p className="field-error" id={`${id}-step-${index}-error`}>
                  {stepProblem}
                </p>
              )}
            </div>
          );
        })}
        {value.steps.length < PLAN_LIMITS.maxSteps && (
          <button
            type="button"
            className="btn edu-small"
            onClick={() => setSteps([...value.steps, { text: "", minutes: NEW_STEP_MINUTES }])}
          >
            <Icon name="plus" size={16} />
            {text.addStep}
          </button>
        )}
        {value.steps.length > 0 && (
          <p className="hint" aria-live="polite">
            {text.stepTotal(sum, minutes)}
            {isFittedDifferent && ` ${text.fitted(fitted.map((step) => step.minutes).join(" · "))}`}
          </p>
        )}
        {error("steps")}
      </fieldset>
      <label>
        {labels.deliverable}
        <input
          maxLength={PLAN_LIMITS.deliverable}
          value={value.deliverable}
          onChange={(event) => set("deliverable", event.target.value)}
          {...field("deliverable")}
        />
      </label>
      {error("deliverable")}
      <label>
        {labels.doneWhen}
        <input
          maxLength={PLAN_LIMITS.doneWhen}
          value={value.doneWhen}
          onChange={(event) => set("doneWhen", event.target.value)}
          {...field("doneWhen")}
        />
      </label>
      {error("doneWhen")}
    </div>
  );
}
