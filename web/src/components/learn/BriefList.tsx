import { Icon } from "../Icon";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { linkHandler } from "../../lib/router";
import { briefPath } from "./BriefDialog";

/**
 * The learner's projects (briefs) with their review progress, for the Dashboard and the
 * Projects page. `onAdd` shows an add action in the list's head; the Projects page has its own.
 */
export function BriefList({ onAdd }: { onAdd?: () => void }) {
  const { copy } = usePreferences();
  const { briefs } = useLearning();
  const text = copy.briefs;
  return (
    <section className="surface" aria-labelledby="brief-list">
      <div className="part">
        <h2 id="brief-list">{text.listTitle}</h2>
        {onAdd && (
          <button type="button" className="chip edu-small" onClick={onAdd}>
            <Icon name="plus" size={13} /> {text.add}
          </button>
        )}
      </div>
      {briefs.length === 0 ? (
        <p className="empty">{text.empty}</p>
      ) : (
        briefs.map((brief) => (
          <div className="row" key={brief.id}>
            <div>
              <a
                className="tabletitle"
                href={briefPath(brief.id)}
                onClick={linkHandler(briefPath(brief.id))}
              >
                {brief.title}
              </a>
              <small>
                {brief.total > 0 ? text.progress(brief.decided, brief.total) : text.noRequirements}
              </small>
            </div>
            <span className="actionsrow">
              {brief.outdated && <span className="edu-tag review">{copy.review.reassess}</span>}
              {brief.total > 0 && brief.decided === brief.total ? (
                <span className="edu-tag known">{text.progress(brief.decided, brief.total)}</span>
              ) : null}
              <a
                className="chip edu-small"
                href={briefPath(brief.id)}
                onClick={linkHandler(briefPath(brief.id))}
              >
                {text.open}
              </a>
            </span>
          </div>
        ))
      )}
    </section>
  );
}
