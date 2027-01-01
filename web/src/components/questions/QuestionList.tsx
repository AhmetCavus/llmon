import { correctAnswers, isDue, type Question } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { dateText } from "../../lib/plan";
import { usePreferences } from "../../lib/preferences";
import { skillOf } from "../cards/CardFields";
import { Icon } from "../Icon";
import { goalClass, GoalTag } from "../learn/GoalTag";

/** Questions with when they are due; the answers show only while editing, so none is given away. */
export function QuestionList({
  questions,
  showSkill = false,
  onEdit,
}: {
  questions: readonly Question[];
  showSkill?: boolean;
  onEdit: (question: Question) => void;
}) {
  const { copy, locale } = usePreferences();
  const { skills, today } = useLearning();
  const text = copy.questions;
  return (
    <ul className="card-list">
      {questions.map((question) => {
        const skill = skillOf(skills, question);
        return (
          <li key={question.id} className={skill ? goalClass(skill.color) : undefined}>
            <div>
              <strong>{question.text}</strong>
              <span className="material-links">
                {showSkill && skill && <GoalTag name={skill.name} color={skill.color} />}
                <small className="meta">
                  {text.fields.summary(question.answers.length, correctAnswers(question).length)} ·{" "}
                  {isDue(question, today)
                    ? copy.practice.dueNow
                    : copy.practice.dueOn(dateText(locale, question.due))}
                </small>
              </span>
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label={text.editQuestion(question.text)}
              title={text.edit}
              onClick={() => onEdit(question)}
            >
              <Icon name="edit" size={15} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
