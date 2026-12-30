import { isDue, type MaterialsPageName } from "@llmon/shared";
import { useState } from "react";
import { useCards } from "../../lib/cards";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { useQuestions } from "../../lib/questions";
import { linkHandler, materialsPath } from "../../lib/router";
import { Icon } from "../Icon";
import { LearnScreen, QuizScreen } from "./PracticeScreen";

/**
 * How many cards and how many questions are due, each with learning or the quiz one click away;
 * nothing while none is due or they could not be loaded. What was opened stays until it is left,
 * also after the last answer.
 */
export function DueLines() {
  const { copy } = usePreferences();
  const { today } = useLearning();
  const { cards, answer: answerCard } = useCards();
  const { questions, answer: answerQuestion } = useQuestions();
  const [open, setOpen] = useState<"learn" | "quiz" | null>(null);
  const dueOf = (items: readonly { due: string }[]) =>
    items.filter((item) => isDue(item, today)).length;
  const screen = { color: null, onExit: () => setOpen(null) };
  return (
    <>
      <DueLine
        page="cards"
        due={dueOf(cards)}
        text={copy.cards}
        action={copy.cards.learn.open}
        onStart={() => setOpen("learn")}
      />
      <DueLine
        page="questions"
        due={dueOf(questions)}
        text={copy.questions}
        action={copy.questions.quiz.open}
        onStart={() => setOpen("quiz")}
      />
      {open === "learn" && (
        <LearnScreen
          {...screen}
          decks={[{ id: "all", name: copy.cards.title, items: cards }]}
          onAnswer={answerCard}
        />
      )}
      {open === "quiz" && (
        <QuizScreen
          {...screen}
          decks={[{ id: "all", name: copy.questions.title, items: questions }]}
          onAnswer={answerQuestion}
        />
      )}
    </>
  );
}

function DueLine({
  page,
  due,
  text,
  action,
  onStart,
}: {
  page: MaterialsPageName;
  due: number;
  text: { dueLine: (count: number) => string; dueLineText: string; showPage: string };
  action: string;
  onStart: () => void;
}) {
  if (due === 0) {
    return null;
  }
  const href = materialsPath({}, page);
  return (
    <section className="edu-review-line surface due-cards" aria-labelledby={`due-${page}`}>
      <div>
        <strong id={`due-${page}`}>{text.dueLine(due)}</strong>
        <p>{text.dueLineText}</p>
      </div>
      <div className="actionsrow">
        <a className="btn" href={href} onClick={linkHandler(href)}>
          {text.showPage}
        </a>
        <button type="button" className="btn secondary" onClick={onStart}>
          <Icon name="play" size={14} /> {action}
        </button>
      </div>
    </section>
  );
}
