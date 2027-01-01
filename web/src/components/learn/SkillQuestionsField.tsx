import { usePreferences } from "../../lib/preferences";
import { useQuestionSuggestions, type SuggestedSkill } from "../../lib/questionSuggestions";
import type { SkillQuestions } from "../../lib/skillQuestions";
import { isChangedQuestion, suggestedRow } from "../../lib/questionRows";
import { Icon } from "../Icon";
import { QuestionsField } from "../questions/QuestionsField";
import { QuestionSuggestions } from "../questions/QuestionSuggestions";

/** The skill's questions in the skill dialog, with the quiz over those already stored. */
export function SkillQuestionsField({
  questions,
  skill,
  onQuiz,
}: {
  questions: SkillQuestions;
  /** The skill as it is typed in the dialog. */
  skill: SuggestedSkill;
  onQuiz: () => void;
}) {
  const { copy } = usePreferences();
  const text = copy.questions;
  const suggestions = useQuestionSuggestions({
    skill,
    unsaved: questions.rows.filter(isChangedQuestion).map((row) => row.text),
    onAccept: async (draft) => questions.change([...questions.rows, suggestedRow(draft)]),
  });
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
        skill={skill.name}
        openKey={questions.openKey}
        onOpen={questions.setOpenKey}
        onChange={questions.change}
      />
      <QuestionSuggestions suggestions={suggestions} />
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
