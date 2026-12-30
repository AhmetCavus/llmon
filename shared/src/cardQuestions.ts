import { z } from "zod";

/**
 * Questions of a learning card. The learner writes them and marks each answer correct or
 * false; the marks decide how the quiz asks: a question with a false answer is a choice that
 * llmon checks, one without is an open question the learner judges. When a card with
 * questions is due is decided in `cards.ts`.
 */

export const QUESTION_LIMITS = { questions: 100, text: 500, answers: 20, answer: 300 } as const;

/**
 * Where a question is in the card's current pass: not asked yet, missed, or known. The card
 * moves up when all are known, and then all are open again.
 */
export const QUESTION_STATES = ["open", "missed", "known"] as const;
export type QuestionState = (typeof QUESTION_STATES)[number];

const answerSchema = z.object({
  text: z.string().trim().min(1, "required").max(QUESTION_LIMITS.answer, "too_long"),
  correct: z.boolean(),
});
export type CardAnswer = z.infer<typeof answerSchema>;

export const cardQuestionSchema = z.object({
  id: z.string(),
  text: z.string(),
  answers: z.array(answerSchema),
  state: z.enum(QUESTION_STATES),
});
export type CardQuestion = z.infer<typeof cardQuestionSchema>;

export const questionInputSchema = z.object({
  /** Missing on a new question. */
  id: z.string().max(64).optional(),
  text: z.string().trim().min(1, "required").max(QUESTION_LIMITS.text, "too_long"),
  answers: z
    .array(answerSchema)
    .max(QUESTION_LIMITS.answers, "too_many")
    .refine((answers) => answers.some((answer) => answer.correct), "no_correct_answer"),
});
export type QuestionInput = z.input<typeof questionInputSchema>;

/** The questions to store after an edit: one with a known id keeps its id and state. */
export function nextQuestions(
  stored: readonly CardQuestion[],
  input: readonly z.output<typeof questionInputSchema>[],
  newId: () => string,
): CardQuestion[] {
  const left = new Map(stored.map((question) => [question.id, question]));
  return input.map(({ id, text, answers }) => {
    const previous = id ? left.get(id) : undefined;
    if (previous) {
      left.delete(previous.id);
    }
    return { id: previous?.id ?? newId(), text, answers, state: previous?.state ?? "open" };
  });
}

/** Whether llmon can check it: there is a false answer to avoid. */
export const isChoice = (question: Pick<CardQuestion, "answers">): boolean =>
  question.answers.some((answer) => !answer.correct);

export const correctAnswers = (question: Pick<CardQuestion, "answers">): CardAnswer[] =>
  question.answers.filter((answer) => answer.correct);

/** Whether exactly the correct answers were picked, each named by its position. */
export const isRight = (
  question: Pick<CardQuestion, "answers">,
  picked: ReadonlySet<number>,
): boolean => question.answers.every((answer, index) => answer.correct === picked.has(index));
