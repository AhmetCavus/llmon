import { usePreferences } from "../../lib/preferences";
import { DialogAction } from "../Dialog";
import { OFFERED_THEMES } from "./films";
import { isGenerated, type FocusTheme } from "./themes";
import type { useStage } from "./useStage";

/**
 * The background in the header of Focus and the quiz: its name, next, and its motion. A
 * generated film also says who made it, which the terms of its model ask for.
 */
export function StageControls({
  stage,
  onTheme,
  view,
}: {
  stage: ReturnType<typeof useStage>;
  /** The learner switched to this background. */
  onTheme?: (theme: FocusTheme) => void;
  /** Hides the panels to look at the background, where there are any to hide. */
  view?: { isOpen: boolean; toggle: () => void } | null;
}) {
  const { copy } = usePreferences();
  const text = copy.focus.background;
  return (
    <div className="stage-controls" role="group" aria-label={text.title}>
      <span className="meta stage-name">
        <span role="status">{text.names[stage.theme]}</span>
        {isGenerated(stage.theme) && <small>{text.credit}</small>}
      </span>
      {OFFERED_THEMES.length > 1 && (
        <DialogAction
          icon="scenery"
          label={text.next}
          tone="tertiary"
          onClick={() => {
            const theme = stage.nextTheme();
            onTheme?.(theme);
          }}
        />
      )}
      <DialogAction
        icon={stage.moving ? "motion" : "motionOff"}
        label={stage.moving ? copy.focus.motionOff : copy.focus.motionOn}
        tone="success"
        onClick={stage.toggleMotion}
      />
      {view && (
        <DialogAction
          icon={view.isOpen ? "viewOff" : "view"}
          label={view.isOpen ? copy.focus.showPanels : copy.focus.hidePanels}
          onClick={view.toggle}
        />
      )}
    </div>
  );
}
