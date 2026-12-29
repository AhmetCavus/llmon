import { usePreferences } from "../../lib/preferences";
import { DialogAction } from "../Dialog";
import type { useStage } from "./useStage";

/** The background in the header of Focus and the quiz: its name, next, and its motion. */
export function StageControls({ stage }: { stage: ReturnType<typeof useStage> }) {
  const { copy } = usePreferences();
  const text = copy.focus.background;
  return (
    <div className="stage-controls" role="group" aria-label={text.title}>
      <span className="meta" role="status">
        {text.names[stage.theme]}
      </span>
      <DialogAction icon="scenery" label={text.next} tone="tertiary" onClick={stage.nextTheme} />
      <DialogAction
        icon={stage.moving ? "motion" : "motionOff"}
        label={stage.moving ? copy.focus.motionOff : copy.focus.motionOn}
        tone="success"
        onClick={stage.toggleMotion}
      />
    </div>
  );
}
