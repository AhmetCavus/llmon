import { isDue } from "@llmon/shared";
import { useState } from "react";
import { useCards } from "../../lib/cards";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { linkHandler, materialsPath } from "../../lib/router";
import { Icon } from "../Icon";
import { QuizScreen } from "./QuizScreen";

/**
 * How many cards are due, with the quiz one click away; nothing while none is due or they
 * could not be loaded. An open quiz stays until it is left, also after its last due card.
 */
export function DueCards() {
  const { copy } = usePreferences();
  const { today } = useLearning();
  const { cards, answer } = useCards();
  const [quizzing, setQuizzing] = useState(false);
  const text = copy.cards;
  const due = cards.filter((card) => isDue(card, today)).length;
  const cardsHref = materialsPath({}, "cards");
  return (
    <>
      {due > 0 && (
        <section className="edu-review-line surface due-cards" aria-labelledby="due-cards">
          <div>
            <strong id="due-cards">{text.dueLine(due)}</strong>
            <p>{text.dueLineText}</p>
          </div>
          <div className="actionsrow">
            <a className="btn" href={cardsHref} onClick={linkHandler(cardsHref)}>
              {text.allCards}
            </a>
            <button type="button" className="btn secondary" onClick={() => setQuizzing(true)}>
              <Icon name="play" size={14} /> {text.quiz.open}
            </button>
          </div>
        </section>
      )}
      {quizzing && (
        <QuizScreen
          color={null}
          decks={[{ id: "all", name: text.title, cards }]}
          onAnswer={answer}
          onExit={() => setQuizzing(false)}
        />
      )}
    </>
  );
}
