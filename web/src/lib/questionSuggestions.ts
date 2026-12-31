import type { QuestionDraft, QuestionSuggestJob, SkillLevel } from "@llmon/shared";
import { useCallback, useState } from "react";
import { useLearning } from "./learning";
import { usePreferences } from "./preferences";
import { useModelJob } from "./useModelJob";

/** The skill as it is on screen; `skillId` is null while it is not stored. */
export type SuggestedSkill = {
  skillId: string | null;
  name: string;
  aliases: string[];
  level: SkillLevel;
  target: SkillLevel;
  outcome: string;
};
/** A suggested question on the page, with why accepting it failed. */
export type Suggestion = { key: number; draft: QuestionDraft; error: string };

/**
 * Suggested questions for a skill. They live only on the page: accepting one hands it to
 * `onAccept`, and one that cannot be stored stays with the reason. The skill is sent only when
 * the learner asks.
 */
export function useQuestionSuggestions({
  skill,
  unsaved,
  onAccept,
}: {
  skill: SuggestedSkill | null;
  /** Questions on screen that are not stored yet, so they are not suggested again. */
  unsaved: readonly string[];
  onAccept: (draft: QuestionDraft) => Promise<unknown>;
}) {
  const { copy, locale } = usePreferences();
  const { session, model, failure } = useLearning();
  const { api } = session;
  const [topic, setTopic] = useState("");
  /** Null before the first answer; `wasEmpty` tells "none found" from "all dealt with". */
  const [found, setFound] = useState<Suggestion[] | null>(null);
  const [wasEmpty, setWasEmpty] = useState(false);
  const [busyKey, setBusyKey] = useState<number | null>(null);
  const [error, setError] = useState("");

  const onFinished = useCallback((job: QuestionSuggestJob) => {
    if (job.state === "done") {
      const drafts = job.questions ?? [];
      setFound(drafts.map((draft, key) => ({ key, draft, error: "" })));
      setWasEmpty(drafts.length === 0);
    }
  }, []);
  const poll = useCallback((id: string) => api.questionSuggestJob(id), [api]);
  const cancelJob = useCallback((id: string) => api.cancelQuestionSuggestJob(id), [api]);
  const task = useModelJob(poll, cancelJob, onFinished);

  async function start() {
    if (!skill?.name.trim()) {
      setError(copy.questions.suggest.needsName);
      return;
    }
    setError("");
    setFound(null);
    const { skillId, name, aliases, level, target, outcome } = skill;
    try {
      task.follow(
        await api.suggestQuestions({
          ...{ skillId, name, aliases, level, target, outcome },
          topic,
          unsaved: unsaved.filter((text) => text.trim()).slice(-50),
          locale,
        }),
      );
    } catch (failed) {
      setError(failure(failed));
    }
  }

  const dismiss = (key: number) =>
    setFound((current) => current && current.filter((entry) => entry.key !== key));

  /** Hands a suggestion over; false when it could not be stored and stays. */
  async function accept({ key, draft }: Suggestion): Promise<boolean> {
    setBusyKey(key);
    try {
      await onAccept(draft);
      dismiss(key);
      return true;
    } catch (failed) {
      const reason = failure(failed);
      setFound(
        (current) =>
          current &&
          current.map((entry) => (entry.key === key ? { ...entry, error: reason } : entry)),
      );
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  return {
    topic,
    setTopic,
    found,
    wasEmpty,
    isBusy: busyKey !== null,
    error: error || (task.error ? failure(task.error) : ""),
    isAvailable: Boolean(model?.assistant),
    job: task.job,
    isRunning: task.running,
    start,
    cancel: task.cancel,
    accept,
    dismiss,
  };
}

export type QuestionSuggestionList = ReturnType<typeof useQuestionSuggestions>;
