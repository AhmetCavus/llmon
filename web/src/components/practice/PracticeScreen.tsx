import type { Card, Question, SkillColor } from "@llmon/shared";
import { useState, type ReactNode } from "react";
import { useDarkStage, usePreferences } from "../../lib/preferences";
import { CardLearning } from "../cards/CardLearning";
import { Dialog } from "../Dialog";
import { FocusBackdrop } from "../focus/FocusBackdrop";
import { StageControls } from "../focus/StageControls";
import { useStage } from "../focus/useStage";
import { Quiz } from "../questions/Quiz";
import type { Deck, PracticeProps } from "./Practice";

/** Learning or the quiz outside Focus, on the same dark stage. */
function PracticeScreen({
  title,
  color,
  onAnswer,
  onExit,
  children,
}: {
  title: string;
  /** The colour of the stage while what is on screen has none. */
  color: SkillColor | null;
  onAnswer: PracticeProps<unknown>["onAnswer"];
  onExit: () => void;
  children: (stage: Omit<PracticeProps<unknown>, "decks">) => ReactNode;
}) {
  useDarkStage();
  const [shownColor, setShownColor] = useState<SkillColor | null>(null);
  const stage = useStage();
  return (
    <Dialog title={title} full onClose={onExit} actions={<StageControls stage={stage} />}>
      <FocusBackdrop stage={stage} color={shownColor ?? color} />
      {children({
        onExit,
        onColor: setShownColor,
        onAnswer: (id, knew) => {
          if (knew) {
            stage.signal("meteor");
          }
          return onAnswer(id, knew);
        },
      })}
    </Dialog>
  );
}

type ScreenProps<T> = {
  decks: readonly Deck<T>[];
  color: SkillColor | null;
  onAnswer: PracticeProps<T>["onAnswer"];
  onExit: () => void;
};

export function LearnScreen({ decks, ...screen }: ScreenProps<Card>) {
  const { copy } = usePreferences();
  return (
    <PracticeScreen title={copy.cards.learn.title} {...screen}>
      {(stage) => <CardLearning decks={decks} {...stage} />}
    </PracticeScreen>
  );
}

export function QuizScreen({ decks, ...screen }: ScreenProps<Question>) {
  const { copy } = usePreferences();
  return (
    <PracticeScreen title={copy.questions.quiz.title} {...screen}>
      {(stage) => <Quiz decks={decks} {...stage} />}
    </PracticeScreen>
  );
}
