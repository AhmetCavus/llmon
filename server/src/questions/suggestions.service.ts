import {
  confirmedDrafts,
  confirmedFalse,
  falseAnswersRequestSchema,
  normaliseFalseAnswers,
  normaliseQuestionDrafts,
  passageText,
  questionSuggestRequestSchema,
  type FalseAnswersJob,
  type QuestionDraft,
  type QuestionSuggestJob,
  type Skill,
} from "@llmon/shared";
import { assistantAvailable } from "../assistant/assistant.agent.js";
import { askAssistant } from "../assistant/assistant.request.js";
import type { Account } from "../platform/access.js";
import { LlmonError } from "../platform/errors.js";
import { modelJobs, type JobView } from "../platform/modelJobs.js";
import { RateLimiter } from "../platform/rateLimit.js";
import { findPassages } from "../skills/docs.retrieval.js";
import * as skills from "../skills/skills.repository.js";
import * as repository from "./questions.repository.js";
import {
  FALSE_ANSWERS_SCHEMA,
  falseAnswersMessages,
  JUDGEMENTS_SCHEMA,
  judgementMessages,
  QUESTIONS_SCHEMA,
  questionsMessages,
} from "./suggestions.prompt.js";

/**
 * Suggested questions for a skill and false answers for a question, on the model queue: the only
 * way questions reach the model. The assistant's agent answers, outside any conversation, and
 * judges its own drafts a second time without their marks; only what both agree on is offered.
 * Suggestions live only in the job's result until the learner accepts them.
 */

const QUESTIONS = "questions";
const FALSE_ANSWERS = "false-answers";
/** How much of the skill's documentation one request gets. */
const DOC_PASSAGES = { passages: 4, characters: 3_000 };
const suggestionsPerAccount = new RateLimiter(30, 60 * 60 * 1000);

const viewOf = <T>({ id, state, position, startedAt, error }: JobView<T>) => ({
  id,
  state,
  position,
  startedAt,
  error: (error as QuestionSuggestJob["error"]) ?? null,
});
const toQuestionsJob = (view: JobView<QuestionDraft[]>): QuestionSuggestJob => ({
  ...viewOf(view),
  questions: view.result,
});
const toFalseAnswersJob = (view: JobView<string[]>): FalseAnswersJob => ({
  ...viewOf(view),
  answers: view.result,
});

export async function startQuestions(account: Account, body: unknown): Promise<QuestionSuggestJob> {
  const { skillId, topic, unsaved, locale, ...skill } = questionSuggestRequestSchema.parse(body);
  const stored = await ownSkill(account, skillId);
  await assertReady(account);
  const view = modelJobs.start<QuestionDraft[]>(account.id, QUESTIONS, async (signal) => {
    const known = [
      ...unsaved.filter(Boolean),
      ...(stored ? await repository.list(account.id, stored.id) : []).map(({ text }) => text),
    ];
    const passages = stored
      ? await findPassages(account.id, [stored], {
          question: topic,
          background: [skill.name, skill.outcome].join("\n"),
          within: stored.id,
          limits: DOC_PASSAGES,
        })
      : [];
    const documentation = passages.map(passageText);
    const requestText = [skill.name, topic, ...known, ...documentation].join(" ");
    const raw = await askAssistant(
      {
        messages: questionsMessages({ skill, topic, known, documentation, locale }),
        schema: QUESTIONS_SCHEMA,
      },
      signal,
    );
    const drafts = normaliseQuestionDrafts(raw, known, requestText).map((draft) => ({
      ...draft,
      answers: shuffled(draft.answers),
    }));
    if (drafts.length === 0) {
      return [];
    }
    const asked = drafts.map(({ text, answers }) => ({
      text,
      answers: answers.map((answer) => answer.text),
    }));
    return confirmedDrafts(drafts, await judged(asked, skill.name, signal));
  });
  return toQuestionsJob(view);
}

export async function startFalseAnswers(account: Account, body: unknown): Promise<FalseAnswersJob> {
  const { skill, text, answers } = falseAnswersRequestSchema.parse(body);
  await assertReady(account);
  const view = modelJobs.start<string[]>(account.id, FALSE_ANSWERS, async (signal) => {
    const raw = await askAssistant(
      { messages: falseAnswersMessages({ text, answers, skill }), schema: FALSE_ANSWERS_SCHEMA },
      signal,
    );
    const suggested = normaliseFalseAnswers(raw, { text, answers });
    if (suggested.length === 0) {
      return [];
    }
    const shown = shuffled([...answers.map((answer) => answer.text), ...suggested]);
    return confirmedFalse(
      shown,
      suggested,
      await judged([{ text, answers: shown }], skill, signal),
    );
  });
  return toFalseAnswersJob(view);
}

export const questionsJob = async (account: Account, id: string): Promise<QuestionSuggestJob> =>
  toQuestionsJob(modelJobs.get<QuestionDraft[]>(account.id, QUESTIONS, id));
export const falseAnswersJob = async (account: Account, id: string): Promise<FalseAnswersJob> =>
  toFalseAnswersJob(modelJobs.get<string[]>(account.id, FALSE_ANSWERS, id));
export const cancelQuestions = async (account: Account, id: string): Promise<{ id: string }> =>
  modelJobs.cancel(account.id, QUESTIONS, id);
export const cancelFalseAnswers = async (account: Account, id: string): Promise<{ id: string }> =>
  modelJobs.cancel(account.id, FALSE_ANSWERS, id);

/** The second judgement: which answers are correct, asked without the marks. */
const judged = (
  questions: Parameters<typeof judgementMessages>[0],
  skill: string,
  signal: AbortSignal,
) =>
  askAssistant(
    { messages: judgementMessages(questions, skill), schema: JUDGEMENTS_SCHEMA },
    signal,
  );

/** The learner's skill of that id; null without one, and another learner's is refused. */
async function ownSkill(account: Account, skillId: string | null): Promise<Skill | null> {
  const skill = skillId === null ? null : await skills.find(account.id, skillId);
  const isForeign = skillId !== null && !skill;
  if (isForeign) {
    throw new LlmonError(400, "invalid_input");
  }
  return skill;
}

async function assertReady(account: Account): Promise<void> {
  if (!(await assistantAvailable())) {
    throw new LlmonError(409, "model_unavailable");
  }
  suggestionsPerAccount.attempt(account.id);
}

function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last -= 1) {
    const other = Math.floor(Math.random() * (last + 1));
    [result[last], result[other]] = [result[other]!, result[last]!];
  }
  return result;
}
