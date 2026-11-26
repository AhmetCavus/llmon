import { BrandMark } from "../components/BrandMark";
import { Icon } from "../components/Icon";
import { usePreferences } from "../lib/preferences";
import { linkHandler, type WorkspaceView } from "../lib/router";

/** Where each empty view's next step leads. Skills is where learning starts. */
const NEXT_STEP: Record<WorkspaceView, string> = {
  dashboard: "/skills",
  skills: "/skills",
  education: "/skills",
  progress: "/education",
};

/**
 * One workspace view. The learning features arrive in their own changes; until a view has
 * data it shows the empty state from the design kit, naming the next step.
 */
export function WorkspacePage({ view }: { view: WorkspaceView }) {
  const { copy } = usePreferences();
  const text = copy.views[view];
  const next = NEXT_STEP[view];
  const here = next === `/${view}`;
  return (
    <>
      <div className="work-head">
        <div>
          <h1>{text.title}</h1>
          <p>{text.lead}</p>
        </div>
      </div>
      <section className="surface empty" aria-labelledby={`${view}-empty`}>
        <BrandMark size={56} />
        <h2 id={`${view}-empty`}>{text.emptyTitle}</h2>
        <p>{text.emptyText}</p>
        {here ? (
          <p className="meta">{copy.views.comingSoon}</p>
        ) : (
          <a className="btn primary" href={next} onClick={linkHandler(next)}>
            {text.emptyAction} <Icon name="next" size={14} />
          </a>
        )}
      </section>
    </>
  );
}
