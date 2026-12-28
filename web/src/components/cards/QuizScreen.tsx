import type { SkillColor } from "@llmon/shared";
import type { ComponentProps } from "react";
import { useDarkStage, usePreferences } from "../../lib/preferences";
import { Dialog } from "../Dialog";
import { FocusAurora } from "../focus/FocusAurora";
import { CardQuiz } from "./CardQuiz";

/** The quiz outside Focus, on the same dark stage with the aurora. */
export function QuizScreen({
  color,
  ...quiz
}: ComponentProps<typeof CardQuiz> & { color: SkillColor | null }) {
  useDarkStage();
  const { copy } = usePreferences();
  return (
    <Dialog title={copy.cards.quiz.title} full onClose={quiz.onExit}>
      <FocusAurora colors={color ? [color] : []} paused={false} />
      <CardQuiz {...quiz} />
    </Dialog>
  );
}
