import { isDue, type Card } from "@llmon/shared";
import { useState } from "react";
import { BrandMark } from "../components/BrandMark";
import { CardDialog } from "../components/cards/CardDialog";
import { CardList } from "../components/cards/CardList";
import { Icon } from "../components/Icon";
import { SkillFilter } from "../components/materials/SkillFilter";
import { MaterialsTabs } from "../components/materials/MaterialsTabs";
import { LearnScreen } from "../components/practice/PracticeScreen";
import { useCards } from "../lib/cards";
import { useLearning } from "../lib/learning";
import { usePreferences } from "../lib/preferences";
import { materialsFiltersOf, useRoute } from "../lib/router";

type Open = { kind: "add" } | { kind: "edit"; card: Card } | { kind: "learn" } | null;

/** Materials, Cards: every learning card, newest first, filtered by skill, and learning them. */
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
              onClick={() => setOpen({ kind: "learn" })}
            >
              <Icon name="play" size={14} /> {text.learn.open}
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
          <SkillFilter page="cards" items={cards} chosen={skillId} />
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
      {open?.kind === "learn" && (
        <LearnScreen
          color={skill?.color ?? null}
          decks={[{ id: "shown", name: text.title, items: shown }]}
          onAnswer={answer}
          onExit={() => setOpen(null)}
        />
      )}
    </>
  );
}
