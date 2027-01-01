import type { SkillColor } from "@llmon/shared";
import { FocusAurora } from "./FocusAurora";
import { FocusFilm } from "./FocusFilm";
import type { useStage } from "./useStage";

/** The background of Focus and the quiz: the chosen theme, on the stage of `useStage`. */
export function FocusBackdrop({
  stage,
  color,
  paused = false,
}: {
  stage: ReturnType<typeof useStage>;
  /** The colour of the aurora; the films keep their own. */
  color: SkillColor | null;
  paused?: boolean;
}) {
  const { theme, moving, cue } = stage;
  if (theme === "aurora") {
    return <FocusAurora colors={color ? [color] : []} paused={paused} moving={moving} cue={cue} />;
  }
  return <FocusFilm key={theme} name={theme} paused={paused} moving={moving} cue={cue} />;
}
