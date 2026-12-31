import {
  identifier,
  isPlausibleToday,
  QUESTION_LIMITS,
  questionCreateSchema,
  questionSaveSchema,
  reviewed,
  reviewSchema,
  type Question,
} from "@llmon/shared";
import type { Account } from "../platform/access.js";
import { LlmonError, notFound } from "../platform/errors.js";
import * as skills from "../skills/skills.repository.js";
import * as repository from "./questions.repository.js";

/**
 * The learner's questions. The skill a question names must be the learner's own. Only
 * `suggestions.service.ts` sends questions to the model, when their learner asks for that.
 */

const invalidInput = () => new LlmonError(400, "invalid_input");

/** All questions, or those of one skill; another learner's skill has none. */
export const list = async (account: Account, skillId: unknown): Promise<Question[]> =>
  repository.list(account.id, identifier.optional().parse(skillId));

/** Adds a question, due at once. */
export async function create(account: Account, input: unknown): Promise<Question> {
  const { today, ...fields } = questionCreateSchema.parse(input);
  checkToday(today);
  if ((await repository.count(account.id)) >= QUESTION_LIMITS.questions) {
    throw new LlmonError(409, "question_limit");
  }
  await checkSkill(account, fields.skillId);
  return repository.create(account.id, { ...fields, box: 0, due: today });
}

/** Changes a question's text, answers and skill; its schedule stays. */
export async function update(account: Account, id: string, input: unknown): Promise<Question> {
  const fields = questionSaveSchema.parse(input);
  await checkSkill(account, fields.skillId);
  return found(await repository.update(account.id, id, fields));
}

export async function remove(account: Account, id: string): Promise<{ id: string }> {
  if (!(await repository.remove(account.id, id))) {
    throw notFound();
  }
  return { id };
}

/** Stores one quiz answer: when the question is due again. */
export async function review(account: Account, id: string, input: unknown): Promise<Question> {
  const { today, knew } = reviewSchema.parse(input);
  checkToday(today);
  const question = found(await repository.find(account.id, id));
  return found(await repository.update(account.id, id, reviewed(question, knew, today)));
}

function found(question: Question | null): Question {
  if (!question) {
    throw notFound();
  }
  return question;
}

function checkToday(today: string): void {
  if (!isPlausibleToday(today, new Date())) {
    throw invalidInput();
  }
}

async function checkSkill(account: Account, skillId: string | null): Promise<void> {
  const isForeign =
    skillId !== null && !(await skills.ownedIds(account.id, [skillId])).has(skillId);
  if (isForeign) {
    throw invalidInput();
  }
}
