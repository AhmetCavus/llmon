import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";
import { calendarDate } from "./plans.js";
import { scheduleFields } from "./repetition.js";

/**
 * Questions and answers ("Q&A") the learner collects for a skill. They mark each answer correct
 * or false, and the marks decide how the quiz asks: a question with a false answer is a choice
 * that llmon checks, one without is an open question the learner judges. Questions are
 * sent to a model only when the learner asks for suggestions (`questionSuggestions.ts`).
 */

export const QUESTION_LIMITS = { questions: 5_000, text: 500, answers: 20, answer: 300 } as const;

export const answerSchema = z.object({
  text: z.string().trim().min(1, "required").max(QUESTION_LIMITS.answer, "too_long"),
  correct: z.boolean(),
});
export type Answer = z.infer<typeof answerSchema>;

export const questionSchema = z.object({
  id: identifier,
  text: z.string(),
  answers: z.array(answerSchema),
  /** Null once its skill is deleted, or when the learner chose none. */
  skillId: identifier.nullable(),
  ...scheduleFields,
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type Question = z.infer<typeof questionSchema>;

export const questionSaveSchema = z.object({
  text: z.string().trim().min(1, "required").max(QUESTION_LIMITS.text, "too_long"),
  answers: z
    .array(answerSchema)
    .max(QUESTION_LIMITS.answers, "too_many")
    .refine((answers) => answers.some((answer) => answer.correct), "no_correct_answer"),
  skillId: identifier.nullable().default(null),
});
export type QuestionSave = z.input<typeof questionSaveSchema>;

/** A new question is due at once, on the learner's date. */
export const questionCreateSchema = questionSaveSchema.extend({ today: calendarDate });
export type QuestionCreate = z.input<typeof questionCreateSchema>;

/** Whether llmon can check it: there is a false answer to avoid. */
export const isChoice = (question: Pick<Question, "answers">): boolean =>
  question.answers.some((answer) => !answer.correct);

export const correctAnswers = (question: Pick<Question, "answers">): Answer[] =>
  question.answers.filter((answer) => answer.correct);

/** Whether exactly the correct answers were picked, each named by its position. */
export const isRight = (
  question: Pick<Question, "answers">,
  picked: ReadonlySet<number>,
): boolean => question.answers.every((answer, index) => answer.correct === picked.has(index));
