import { isDue, type Card } from "@llmon/shared";
import { useState } from "react";
import { BrandMark } from "../components/BrandMark";
import { CardDialog } from "../components/cards/CardDialog";
import { CardList } from "../components/cards/CardList";
import { QuizScreen } from "../components/cards/QuizScreen";
import { FilterGroup } from "../components/FilterGroup";
import { Icon } from "../components/Icon";
import { GoalDot } from "../components/learn/GoalTag";
import { MaterialsTabs } from "../components/materials/MaterialsTabs";
import { useCards } from "../lib/cards";
import { useLearning } from "../lib/learning";
import { usePreferences } from "../lib/preferences";
import { materialsFiltersOf, materialsPath, navigate, useRoute } from "../lib/router";

type Open = { kind: "add" } | { kind: "edit"; card: Card } | { kind: "quiz" } | null;

/** Materials, Cards: every learning card, newest first, filtered by skill, and the quiz. */
export function CardsPage() {
  const { copy } = usePreferences();
  const { skills, today } = useLearning();
  const { cards, loaded, error, reload, add, answer } = useCards();
  const { skillId } = materialsFiltersOf(useRoute().query);
  const [open, setOpen] = useState<Open>(null);
  const text = copy.cards;
  const view = copy.views.materials;
  const shown = skillId ? cards.filter((card) => card.skillId === skillId) : cards;
  const due = shown.filter((card) => isDue(card, today)).length;
  const skill = skills.find((entry) => entry.id === skillId) ?? null;
  const usedSkills = skills.filter(
    (entry) => entry.id === skillId || cards.some((card) => card.skillId === entry.id),
  );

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
        {cards.length > 0 && (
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
      <MaterialsTabs current="cards" />
      {error && (
        <p className="surface danger" role="alert">
          {error}
        </p>
      )}
      {!loaded ? (
        <p className="surface hint">{text.loading}</p>
      ) : cards.length === 0 ? (
        !error && (
          <section className="surface empty" aria-labelledby="cards-empty">
            <BrandMark size={56} />
            <h2 id="cards-empty">{text.emptyTitle}</h2>
            <p>{text.emptyText}</p>
            <div className="actionsrow">{addButton(true)}</div>
          </section>
        )
      ) : (
        <>
          {usedSkills.length > 0 && (
            <section className="surface material-filters" aria-label={copy.materials.filters}>
              <FilterGroup
                label={copy.materials.skill}
                entries={usedSkills.map((entry) => ({
                  id: entry.id,
                  name: entry.name,
                  icon: <GoalDot color={entry.color} />,
                }))}
                chosen={skillId}
                onPick={(next) =>
                  navigate(materialsPath(next ? { skillId: next } : {}, "cards"), { replace: true })
                }
              />
            </section>
          )}
          <section className="surface" aria-labelledby="cards-list">
            <div className="part">
              <h2 id="cards-list">{text.title}</h2>
              <span className="meta">{text.count(shown.length, due)}</span>
            </div>
            {shown.length === 0 ? (
              <p className="empty">{text.noMatch}</p>
            ) : (
              <CardList
                cards={shown}
                showSkill
                onEdit={(card) => setOpen({ kind: "edit", card })}
              />
            )}
          </section>
        </>
      )}
      {(open?.kind === "add" || open?.kind === "edit") && (
        <CardDialog
          card={open.kind === "edit" ? open.card : null}
          skillId={skill?.id}
          onAdd={(card) => add([card])}
          onChanged={reload}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === "quiz" && (
        <QuizScreen
          color={skill?.color ?? null}
          decks={[{ id: "shown", name: text.title, cards: shown }]}
          onAnswer={answer}
          onExit={() => setOpen(null)}
        />
      )}
    </>
  );
}
