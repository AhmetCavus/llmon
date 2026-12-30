import type { Card, CardSave } from "@llmon/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLearning } from "./learning";

export type LearnerCards = {
  /** Every card, newest first. */
  cards: Card[];
  loaded: boolean;
  error: string | null;
  reload: () => Promise<void>;
  add: (cards: CardSave[], sessionId?: string | null) => Promise<void>;
  /** Stores a quiz answer, one after the other, so two for one card keep their order. */
  answer: (id: string, knew: boolean, questionId: string | null) => Promise<void>;
};

/** The learner's cards, loaded where they are shown (Focus and Materials), like materials. */
export function useCards(): LearnerCards {
  const { session, today, failure } = useLearning();
  const [cards, setCards] = useState<Card[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answers = useRef<Promise<unknown>>(Promise.resolve());

  const reload = useCallback(async () => {
    try {
      setCards(await session.api.cards());
      setError(null);
    } catch (failed) {
      setError(failure(failed));
    } finally {
      setLoaded(true);
    }
  }, [failure, session.api]);
  useEffect(() => {
    void reload();
  }, [reload]);

  const add = useCallback(
    async (added: CardSave[], sessionId: string | null = null) => {
      const created = await session.api.createCards({ today, sessionId, cards: added });
      setCards((current) => [...created.reverse(), ...current]);
    },
    [session.api, today],
  );

  const answer = useCallback(
    (id: string, knew: boolean, questionId: string | null) => {
      const stored = answers.current.then(async () => {
        const next = await session.api.reviewCard(id, { today, knew, questionId });
        setCards((current) => current.map((card) => (card.id === id ? next : card)));
      });
      // A failed answer must not hold back the ones after it.
      answers.current = stored.catch(() => undefined);
      return stored;
    },
    [session.api, today],
  );
  return { cards, loaded, error, reload, add, answer };
}
