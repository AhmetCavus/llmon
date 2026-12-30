import { cardColor, isDue, type Card } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { dateText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { Icon } from "../Icon";
import { goalClass, GoalTag } from "../learn/GoalTag";
import { experienceTitle } from "../learn/parts";
import { skillOf } from "./CardFields";

/** Cards with key and description, where they belong and when they are due; each can be edited. */
export function CardList({
  cards,
  showSkill = false,
  onEdit,
}: {
  cards: readonly Card[];
  showSkill?: boolean;
  onEdit: (card: Card) => void;
}) {
  const { copy, locale } = usePreferences();
  const { skills, experience, today } = useLearning();
  const text = copy.cards;
  return (
    <ul className="card-list">
      {cards.map((card) => {
        const skill = showSkill ? skillOf(skills, card) : null;
        const color = cardColor(card, skills);
        const entry = experience.find(({ id }) => id === card.experienceId);
        return (
          <li key={card.id} className={color ? goalClass(color) : undefined}>
            <div>
              <strong>{card.term}</strong>
              <p>{card.description}</p>
              {card.scene && <p className="scene-line">{card.scene.line}</p>}
              <span className="material-links">
                {skill && <GoalTag name={skill.name} color={skill.color} />}
                {entry && <span className="edu-tag">{experienceTitle(entry)}</span>}
                {card.questions.length > 0 && (
                  <span className="edu-tag">{text.questions.count(card.questions.length)}</span>
                )}
                <small className="meta">
                  {isDue(card, today) ? text.dueNow : text.dueOn(dateText(locale, card.due))}
                </small>
              </span>
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label={text.editCard(card.term)}
              title={text.edit}
              onClick={() => onEdit(card)}
            >
              <Icon name="edit" size={15} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
