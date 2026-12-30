import { usePreferences } from "../../lib/preferences";
import type { SkillQuestions } from "../../lib/skillQuestions";
import { Icon } from "../Icon";
import { QuestionsField } from "../questions/QuestionsField";

/** The skill's questions in the skill dialog, with the quiz over those already stored. */
export function SkillQuestionsField({
  questions,
  onQuiz,
}: {
  questions: SkillQuestions;
  onQuiz: () => void;
}) {
  const { copy } = usePreferences();
  const text = copy.questions;
  const hasStored = questions.stored.length > 0;
  if (questions.state === "loading") {
    return <p className="hint">{text.loading}</p>;
  }
  if (questions.state === "failed") {
    return (
      <p className="alert error" role="alert">
        {text.loadFailed}{" "}
        <button type="button" className="linkbtn" onClick={questions.retry}>
          {text.retry}
        </button>
      </p>
    );
  }
  return (
    <>
      <QuestionsField
        rows={questions.rows}
        openKey={questions.openKey}
        onOpen={questions.setOpenKey}
        onChange={questions.change}
      />
      {hasStored && (
        <div className="actionsrow">
          <button type="button" className="btn secondary" onClick={onQuiz}>
            <Icon name="play" size={14} /> {text.quiz.open}
          </button>
          {questions.isChanged && <small className="hint">{text.quizStored}</small>}
        </div>
      )}
    </>
  );
}
