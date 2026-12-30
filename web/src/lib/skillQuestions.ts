import { toApiError, type Question } from "@llmon/shared";
import { useCallback, useEffect, useState } from "react";
import { useInOrder } from "./inOrder";
import { useLearning } from "./learning";
import { usePreferences } from "./preferences";
import {
  isChangedQuestion,
  isEmptyQuestion,
  questionInput,
  questionProblem,
  questionRow,
  type QuestionRow,
} from "./questionRows";

/**
 * The questions shown in the skill dialog. Nothing is sent until `save`, which runs after the
 * skill itself is stored. A question that cannot be stored keeps its text and its error, and
 * the next save tries it again. Quiz answers are stored at once.
 */
export function useSkillQuestions(skillId: string | null) {
  const { copy } = usePreferences();
  const { session, today, failure } = useLearning();
  const { api } = session;
  const [rows, setRows] = useState<QuestionRow[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">(skillId ? "loading" : "ready");
  const [attempt, setAttempt] = useState(0);
  const inOrder = useInOrder();

  // Only for the skill the dialog was opened with; one created here starts from its rows.
  const [openedId] = useState(skillId);
  useEffect(() => {
    if (!openedId) {
      return;
    }
    let current = true;
    setState("loading");
    api.questions(openedId).then(
      (questions) => {
        if (current) {
          // The oldest first, so new ones are added below.
          setRows(questions.reverse().map(questionRow));
          setState("ready");
        }
      },
      (failed) => {
        if (current) {
          failure(failed);
          setState("failed");
        }
      },
    );
    return () => {
      current = false;
    };
    // `failure` changes with the language only; that must not load the questions again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, openedId, attempt]);

  /** Takes the edited rows; a changed one loses its error. */
  function change(next: QuestionRow[]) {
    const kept = new Set(next.map((row) => row.key));
    const gone = rows.flatMap((row) => (row.stored && !kept.has(row.key) ? row.stored.id : []));
    setRemoved((current) => [...current, ...gone]);
    setRows(next.map((row) => (rows.includes(row) ? row : { ...row, error: "" })));
  }

  /** Marks questions that cannot be saved and opens the first; false when there are any. */
  function check(): boolean {
    const checked = rows.map((row) => ({
      ...row,
      error: isEmptyQuestion(row) ? "" : questionProblem(copy, row),
    }));
    setRows(checked);
    const first = checked.find((row) => row.error);
    if (first) {
      setOpenKey(first.key);
    }
    return !first;
  }

  /** Stores the changes for a stored skill; returns how many could not be stored. */
  async function save(id: string): Promise<number> {
    const stillRemoved: string[] = [];
    for (const questionId of removed) {
      try {
        await api.deleteQuestion(questionId);
      } catch (failed) {
        const isGone = toApiError(failed).code === "not_found";
        if (!isGone) {
          failure(failed);
          stillRemoved.push(questionId);
        }
      }
    }
    const result: QuestionRow[] = [];
    for (const row of rows.filter((entry) => !isEmptyQuestion(entry))) {
      if (!isChangedQuestion(row)) {
        result.push(row);
        continue;
      }
      const input = questionInput(row, id);
      try {
        const saved = row.stored
          ? await api.updateQuestion(row.stored.id, input)
          : await api.createQuestion({ ...input, today });
        result.push({ ...questionRow(saved), key: row.key });
      } catch (failed) {
        result.push({ ...row, error: failure(failed) });
      }
    }
    setRows(result);
    setRemoved(stillRemoved);
    const notStored = result.filter((row) => row.error);
    if (notStored[0]) {
      setOpenKey(notStored[0].key);
    }
    return notStored.length + stillRemoved.length;
  }

  const answer = (id: string, knew: boolean) =>
    inOrder(async () => {
      const next = await api.reviewQuestion(id, { today, knew });
      setRows((current) =>
        current.map((row) => (row.stored?.id === id ? { ...row, stored: next } : row)),
      );
    });

  return {
    rows,
    state,
    openKey,
    setOpenKey,
    change,
    check,
    save,
    answer,
    /** The questions as they are stored, which the quiz asks. */
    stored: rows.flatMap((row): Question[] => (row.stored ? [row.stored] : [])),
    isChanged: removed.length > 0 || rows.some(isChangedQuestion),
    retry: useCallback(() => setAttempt((count) => count + 1), []),
  };
}

export type SkillQuestions = ReturnType<typeof useSkillQuestions>;
