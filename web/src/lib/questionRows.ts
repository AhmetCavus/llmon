import {
  QUESTION_LIMITS,
  questionSaveSchema,
  type Copy,
  type Question,
  type QuestionDraft,
  type QuestionSave,
} from "@llmon/shared";

export type AnswerRow = { key: string; text: string; correct: boolean };
/** A question as it is edited; `key` is stable for React. */
export type QuestionRow = {
  key: string;
  text: string;
  answers: AnswerRow[];
  /** What the server holds; null for a new question. */
  stored: Question | null;
  /** Why it could not be stored. */
  error: string;
};

let next = 0;
const newKey = () => `question-${++next}`;
export const newAnswer = (correct: boolean): AnswerRow => ({ key: newKey(), text: "", correct });

export const newQuestion = (): QuestionRow => ({
  key: newKey(),
  text: "",
  answers: [newAnswer(true), newAnswer(false)],
  stored: null,
  error: "",
});

/** A suggested question as a new row, which can be edited like any other. */
export const suggestedRow = ({ text, answers }: QuestionDraft): QuestionRow => ({
  ...newQuestion(),
  text,
  answers: answers.map((answer) => ({ ...answer, key: newKey() })),
});

export const questionRow = (question: Question): QuestionRow => ({
  key: question.id,
  text: question.text,
  answers: question.answers.map((answer) => ({ ...answer, key: newKey() })),
  stored: question,
  error: "",
});

/** The answers with a text; empty rows are left out when saving. */
export const writtenAnswers = (row: QuestionRow) =>
  row.answers.filter((answer) => answer.text.trim());

/** A new row nothing was typed into. */
export const isEmptyQuestion = (row: QuestionRow) =>
  !row.stored && !row.text.trim() && writtenAnswers(row).length === 0;

export const questionInput = (row: QuestionRow, skillId: string | null): QuestionSave => ({
  text: row.text.trim(),
  answers: writtenAnswers(row).map(({ text, correct }) => ({ text: text.trim(), correct })),
  skillId,
});

export function isChangedQuestion(row: QuestionRow): boolean {
  if (!row.stored) {
    return !isEmptyQuestion(row);
  }
  const { text, answers } = questionInput(row, null);
  return text !== row.stored.text || JSON.stringify(answers) !== JSON.stringify(row.stored.answers);
}

/** What keeps a question from being saved; empty when nothing does. */
export function questionProblem(copy: Copy, row: QuestionRow): string {
  const parsed = questionSaveSchema.safeParse(questionInput(row, null));
  if (parsed.success) {
    return "";
  }
  const { path, message } = parsed.error.issues[0]!;
  const text = copy.questions.fields;
  if (message === "no_correct_answer") {
    return text.needsCorrect;
  }
  if (message === "required") {
    return text.needsText;
  }
  return text.tooLong(path[0] === "text" ? QUESTION_LIMITS.text : QUESTION_LIMITS.answer);
}
