import type { SkillColor } from "@llmon/shared";
import type { ComponentProps } from "react";
import { useDarkStage, usePreferences } from "../../lib/preferences";
import { Dialog } from "../Dialog";
import { FocusAurora } from "../focus/FocusAurora";
import { MotionAction, useStage } from "../focus/useStage";
import { CardQuiz } from "./CardQuiz";

/** The quiz outside Focus, on the same dark stage with the aurora. */
export function QuizScreen({
  color,
  onAnswer,
  ...quiz
}: ComponentProps<typeof CardQuiz> & { color: SkillColor | null }) {
  useDarkStage();
  const { copy } = usePreferences();
  const { cue, signal, moving, toggleMotion } = useStage();
  return (
    <Dialog
      title={copy.cards.quiz.title}
      full
      onClose={quiz.onExit}
      actions={<MotionAction moving={moving} onToggle={toggleMotion} />}
    >
      <FocusAurora colors={color ? [color] : []} moving={moving} cue={cue} />
      <CardQuiz
        {...quiz}
        onAnswer={(id, knew) => {
          if (knew) {
            signal("meteor");
          }
          return onAnswer(id, knew);
        }}
      />
    </Dialog>
  );
}
