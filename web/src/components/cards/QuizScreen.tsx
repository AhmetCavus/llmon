import type { SkillColor } from "@llmon/shared";
import { useState, type ComponentProps } from "react";
import { useDarkStage, usePreferences } from "../../lib/preferences";
import { Dialog } from "../Dialog";
import { FocusBackdrop } from "../focus/FocusBackdrop";
import { StageControls } from "../focus/StageControls";
import { useStage } from "../focus/useStage";
import { CardQuiz } from "./CardQuiz";

/** The quiz outside Focus, on the same dark stage. */
export function QuizScreen({
  color,
  onAnswer,
  ...quiz
}: Omit<ComponentProps<typeof CardQuiz>, "onColor"> & { color: SkillColor | null }) {
  useDarkStage();
  const { copy } = usePreferences();
  const [cardColor, setCardColor] = useState<SkillColor | null>(null);
  const stageColor = cardColor ?? color;
  const stage = useStage();
  return (
    <Dialog
      title={copy.cards.quiz.title}
      full
      onClose={quiz.onExit}
      actions={<StageControls stage={stage} />}
    >
      <FocusBackdrop stage={stage} color={stageColor} />
      <CardQuiz
        {...quiz}
        onColor={setCardColor}
        onAnswer={(id, knew, questionId) => {
          if (knew) {
            stage.signal("meteor");
          }
          return onAnswer(id, knew, questionId);
        }}
      />
    </Dialog>
  );
}
