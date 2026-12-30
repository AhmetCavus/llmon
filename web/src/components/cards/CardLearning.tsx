import { CARD_HIDES, cardColor, cardEntries, type Card, type CardHide } from "@llmon/shared";
import { useState } from "react";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { ChoiceChips } from "../practice/ChoiceChips";
import { Practice, type PracticeProps } from "../practice/Practice";
import { RecallTurn } from "../practice/RecallTurn";

/** Learning cards: the key recalls the description or the other way round. */
export function CardLearning(props: PracticeProps<Card>) {
  const { copy } = usePreferences();
  const { skills } = useLearning();
  const { fields, learn: text } = copy.cards;
  const [hide, setHide] = useState<CardHide>("description");
  return (
    <Practice
      {...props}
      text={text}
      options={
        <ChoiceChips
          label={text.hide}
          chosen={hide}
          onPick={setHide}
          options={CARD_HIDES.map((id) => ({ id, name: text.hides[id] }))}
        />
      }
      entriesOf={(cards) => cardEntries(cards, hide)}
      describe={({ card }) => ({
        id: card.id,
        title: card.term,
        text: card.description,
        color: cardColor(card, skills),
      })}
      turn={({ entry: { card, hidden }, ...turn }) => {
        const shown = hidden === "term" ? "description" : "term";
        return (
          <RecallTurn
            {...turn}
            front={{ label: fields[shown], text: card[shown] }}
            back={{ label: fields[hidden], texts: [card[hidden]] }}
            line={card.scene?.line}
            prompt={text.reveal[hidden]}
            promptKeys={text.revealKeys}
          />
        );
      }}
    />
  );
}
