import type { Card, CardSave } from "@llmon/shared";
import { useCallback, useEffect, useState } from "react";
import { useInOrder } from "./inOrder";
import { useLearning } from "./learning";

export type LearnerCards = {
  /** Every card, newest first. */
  cards: Card[];
  loaded: boolean;
  error: string | null;
  reload: () => Promise<void>;
  add: (cards: CardSave[], sessionId?: string | null) => Promise<Card[]>;
  /** Stores an answer given while learning. */
  answer: (id: string, knew: boolean) => Promise<void>;
};

/** The learner's cards, loaded where they are shown (Focus and Materials), like materials. */
export function useCards(): LearnerCards {
  const { session, today, failure } = useLearning();
  const [cards, setCards] = useState<Card[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inOrder = useInOrder();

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
      const newest = created.reverse();
      setCards((current) => [...newest, ...current]);
      return newest;
    },
    [session.api, today],
  );

  const answer = useCallback(
    (id: string, knew: boolean) =>
      inOrder(async () => {
        const next = await session.api.reviewCard(id, { today, knew });
        setCards((current) => current.map((card) => (card.id === id ? next : card)));
      }),
    [inOrder, session.api, today],
  );
  return { cards, loaded, error, reload, add, answer };
}
