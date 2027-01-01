import { isDue, type Question } from "@llmon/shared";
import { useState } from "react";
import { BrandMark } from "../components/BrandMark";
import { QuestionDialog } from "../components/questions/QuestionDialog";
import { QuestionList } from "../components/questions/QuestionList";
import { Icon } from "../components/Icon";
import { SkillFilter } from "../components/materials/SkillFilter";
import { MaterialsTabs } from "../components/materials/MaterialsTabs";
import { QuizScreen } from "../components/practice/PracticeScreen";
import { useQuestions } from "../lib/questions";
import { useLearning } from "../lib/learning";
import { usePreferences } from "../lib/preferences";
import { materialsFiltersOf, useRoute } from "../lib/router";

type Open = { kind: "add" } | { kind: "edit"; question: Question } | { kind: "quiz" } | null;

/** Materials, Q&A: every question, newest first, filtered by skill, and the quiz. */
export function QuestionsPage() {
  const { copy } = usePreferences();
  const { skills, today } = useLearning();
  const { questions, loaded, error, reload, add, answer } = useQuestions();
  const { skillId } = materialsFiltersOf(useRoute().query);
  const [open, setOpen] = useState<Open>(null);
  const text = copy.questions;
  const view = copy.views.materials;
  const shown = skillId ? questions.filter((question) => question.skillId === skillId) : questions;
  const due = shown.filter((question) => isDue(question, today)).length;
  const skill = skills.find((entry) => entry.id === skillId) ?? null;

  const addButton = (primary: boolean) => (
    <button
      type="button"
      className={`btn ${primary ? "primary" : ""}`}
      onClick={() => setOpen({ kind: "add" })}
    >
      <Icon name="plus" size={15} /> {text.add}
    </button>
  );

  return (
    <>
      <div className="work-head">
        <div>
          <h1>{view.title}</h1>
          <p>{view.lead}</p>
        </div>
        {questions.length > 0 && (
          <div className="actionsrow">
            {addButton(false)}
            <button
              type="button"
              className="btn primary"
              disabled={shown.length === 0}
              onClick={() => setOpen({ kind: "quiz" })}
            >
              <Icon name="play" size={14} /> {text.quiz.open}
            </button>
          </div>
        )}
      </div>
      <MaterialsTabs current="questions" />
      {error && (
        <p className="surface danger" role="alert">
          {error}
        </p>
      )}
      {!loaded ? (
        <p className="surface hint">{text.loading}</p>
      ) : questions.length === 0 ? (
        !error && (
          <section className="surface empty" aria-labelledby="questions-empty">
            <BrandMark size={56} />
            <h2 id="questions-empty">{text.emptyTitle}</h2>
            <p>{text.emptyText}</p>
            <div className="actionsrow">{addButton(true)}</div>
          </section>
        )
      ) : (
        <>
          <SkillFilter page="questions" items={questions} chosen={skillId} />
          <section className="surface" aria-labelledby="questions-list">
            <div className="part">
              <h2 id="questions-list">{text.title}</h2>
              <span className="meta">{text.count(shown.length, due)}</span>
            </div>
            {shown.length === 0 ? (
              <p className="empty">{text.noMatch}</p>
            ) : (
              <QuestionList
                questions={shown}
                showSkill
                onEdit={(question) => setOpen({ kind: "edit", question })}
              />
            )}
          </section>
        </>
      )}
      {(open?.kind === "add" || open?.kind === "edit") && (
        <QuestionDialog
          question={open.kind === "edit" ? open.question : null}
          skillId={skill?.id}
          onAdd={add}
          onChanged={reload}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === "quiz" && (
        <QuizScreen
          color={skill?.color ?? null}
          decks={[{ id: "shown", name: text.title, items: shown }]}
          onAnswer={answer}
          onExit={() => setOpen(null)}
        />
      )}
    </>
  );
}
