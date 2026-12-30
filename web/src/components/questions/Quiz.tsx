import { correctAnswers, isChoice, type Question } from "@llmon/shared";
import { useLearning } from "../../lib/learning";
import { usePreferences } from "../../lib/preferences";
import { Practice, type PracticeProps } from "../practice/Practice";
import { RecallTurn } from "../practice/RecallTurn";
import { ChoiceTurn } from "./ChoiceTurn";

/** The quiz: llmon checks a question with false answers, an open one the learner judges. */
export function Quiz(props: PracticeProps<Question>) {
  const { copy } = usePreferences();
  const { skills } = useLearning();
  const text = copy.questions.quiz;
  const answersOf = (question: Question) => correctAnswers(question).map((answer) => answer.text);
  return (
    <Practice
      {...props}
      text={text}
      entriesOf={(questions) => questions}
      describe={(question) => ({
        id: question.id,
        title: question.text,
        text: answersOf(question).join("\n"),
        color: skills.find(({ id }) => id === question.skillId)?.color ?? null,
      })}
      turn={({ entry: question, ...turn }) => {
        if (isChoice(question)) {
          return <ChoiceTurn {...turn} question={question} />;
        }
        const answers = answersOf(question);
        return (
          <RecallTurn
            {...turn}
            front={{ label: text.question, text: question.text }}
            back={{ label: text.answer(answers.length), texts: answers }}
            prompt={text.revealAnswer}
            promptKeys={text.revealAnswerKeys}
          />
        );
      }}
    />
  );
}
