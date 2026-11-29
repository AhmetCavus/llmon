import type { PlanStep } from "@llmon/shared";
import { durationText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";

/**
 * What makes a planned session actionable: its steps with minutes, the result it produces,
 * the done-when check and the resources it uses (unverified links, opened in a new tab).
 * Renders nothing for a session without any of it, such as one added by hand.
 */
export function SessionDetail({
  steps,
  deliverable,
  doneWhen,
  resources,
}: {
  steps: readonly PlanStep[];
  deliverable: string;
  doneWhen: string;
  resources: readonly { title: string; url: string; provider: string }[];
}) {
  const { copy } = usePreferences();
  const text = copy.plan.session;
  if (steps.length === 0 && !deliverable && !doneWhen && resources.length === 0) {
    return null;
  }
  return (
    <div className="session-detail">
      {steps.length > 0 && (
        <>
          <h4>{text.steps}</h4>
          <ol className="session-steps">
            {steps.map((step, index) => (
              <li key={index}>
                <span>{step.text}</span>
                <small>{durationText(copy, step.minutes)}</small>
              </li>
            ))}
          </ol>
        </>
      )}
      {(deliverable || doneWhen) && (
        <dl className="session-result">
          {deliverable && (
            <div>
              <dt>{text.deliverable}</dt>
              <dd>{deliverable}</dd>
            </div>
          )}
          {doneWhen && (
            <div>
              <dt>{text.doneWhen}</dt>
              <dd>{doneWhen}</dd>
            </div>
          )}
        </dl>
      )}
      {resources.length > 0 && (
        <>
          <h4>{text.resources}</h4>
          <ul className="session-resources">
            {resources.map((resource) => (
              <li key={resource.url}>
                <a href={resource.url} target="_blank" rel="noopener noreferrer">
                  {resource.title} ↗
                </a>{" "}
                <small>
                  {resource.provider} ·{" "}
                  <span className="edu-tag review">{copy.plan.builder.unverified}</span>
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
