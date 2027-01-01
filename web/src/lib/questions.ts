import type { Question, QuestionSave } from "@llmon/shared";
import { useCallback, useEffect, useState } from "react";
import { useInOrder } from "./inOrder";
import { useLearning } from "./learning";

export type LearnerQuestions = {
  /** Every question, newest first. */
  questions: Question[];
  loaded: boolean;
  error: string | null;
  reload: () => Promise<void>;
  add: (question: QuestionSave) => Promise<void>;
  /** Stores a quiz answer. */
  answer: (id: string, knew: boolean) => Promise<void>;
};

/** The learner's questions, loaded where they are shown (Focus, Materials, the Dashboard). */
export function useQuestions(): LearnerQuestions {
  const { session, today, failure } = useLearning();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inOrder = useInOrder();

  const reload = useCallback(async () => {
    try {
      setQuestions(await session.api.questions());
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
    async (question: QuestionSave) => {
      const created = await session.api.createQuestion({ ...question, today });
      setQuestions((current) => [created, ...current]);
    },
    [session.api, today],
  );

  const answer = useCallback(
    (id: string, knew: boolean) =>
      inOrder(async () => {
        const next = await session.api.reviewQuestion(id, { today, knew });
        setQuestions((current) => current.map((entry) => (entry.id === id ? next : entry)));
      }),
    [inOrder, session.api, today],
  );
  return { questions, loaded, error, reload, add, answer };
}
