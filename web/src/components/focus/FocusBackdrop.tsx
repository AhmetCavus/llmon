import type { SkillColor } from "@llmon/shared";
import { FocusAurora } from "./FocusAurora";
import { FocusScene } from "./FocusScene";
import type { useStage } from "./useStage";

/** The background of Focus and the quiz: the chosen theme, on the stage of `useStage`. */
export function FocusBackdrop({
  stage,
  color,
  paused = false,
}: {
  stage: ReturnType<typeof useStage>;
  /** The colour of the aurora; the other themes keep their own. */
  color: SkillColor | null;
  paused?: boolean;
}) {
  const { theme, moving, cue } = stage;
  if (theme === "aurora") {
    return <FocusAurora colors={color ? [color] : []} paused={paused} moving={moving} cue={cue} />;
  }
  return <FocusScene key={theme} name={theme} paused={paused} moving={moving} cue={cue} />;
}
