import { z } from "zod";
import { OTHER_SCRIPT } from "./cardScenes.js";
import { identifier } from "./contracts.js";
import { JOB_ERRORS, JOB_STATES } from "./model.js";
import { answerSchema, isRight, QUESTION_LIMITS } from "./questions.js";
import { SKILL_LEVELS, SKILL_LIMITS } from "./skills.js";

/**
 * Suggested questions and false answers. The model drafts them, these rules drop what cannot be
 * used, and a second judgement without the marks drops what the model does not agree on itself.
 * The learner accepts each one; questions are sent to the model only for these requests.
 */

export const SUGGESTION_LIMITS = {
  questions: 5,
  /** The false answers a suggested question has at least. */
  minFalse: 2,
  /** The false answers offered for a question of the learner. */
  falseAnswers: 3,
  topic: 200,
  /** The questions of the skill the model is told not to repeat, and how much of each. */
  known: 50,
  knownText: 160,
} as const;

/** A question as it is suggested: what the learner stores once they accept it. */
export const questionDraftSchema = z.object({ text: z.string(), answers: z.array(answerSchema) });
export type QuestionDraft = z.infer<typeof questionDraftSchema>;

const skillName = z.string().trim().max(SKILL_LIMITS.name, "too_long");

/** The skill as it is on screen, saved or not. */
export const questionSuggestRequestSchema = z.object({
  /** Null for a skill that is not stored yet. */
  skillId: identifier.nullable().default(null),
  name: skillName.min(1, "required"),
  aliases: z
    .array(skillName)
    .max(SKILL_LIMITS.aliases * 2)
    .default([]),
  level: z.enum(SKILL_LEVELS).default("unassessed"),
  target: z.enum(SKILL_LEVELS).default("independent"),
  outcome: z.string().trim().max(SKILL_LIMITS.outcome, "too_long").default(""),
  topic: z.string().trim().max(SUGGESTION_LIMITS.topic, "too_long").default(""),
  /** Questions on screen that are not stored yet. */
  unsaved: z
    .array(z.string().trim().max(QUESTION_LIMITS.text))
    .max(SUGGESTION_LIMITS.known)
    .default([]),
  locale: z.enum(["en", "de"]).default("en"),
});
export type QuestionSuggestRequest = z.input<typeof questionSuggestRequestSchema>;

/** A question with at least one correct answer that gets false ones. */
export const falseAnswersRequestSchema = z.object({
  /** The name of the question's skill, saved or not; empty without one. */
  skill: skillName.default(""),
  text: z.string().trim().min(1, "required").max(QUESTION_LIMITS.text, "too_long"),
  answers: z
    .array(answerSchema)
    .max(QUESTION_LIMITS.answers - 1, "too_many")
    .refine((answers) => answers.some((answer) => answer.correct), "no_correct_answer"),
});
export type FalseAnswersRequest = z.input<typeof falseAnswersRequestSchema>;

const jobFields = {
  id: z.string(),
  state: z.enum(JOB_STATES),
  position: z.number().int().min(0),
  startedAt: z.string().datetime(),
  error: z.enum(JOB_ERRORS).nullable(),
};
export const questionSuggestJobSchema = z.object({
  ...jobFields,
  questions: z.array(questionDraftSchema).nullable(),
});
export type QuestionSuggestJob = z.infer<typeof questionSuggestJobSchema>;
export const falseAnswersJobSchema = z.object({
  ...jobFields,
  answers: z.array(z.string()).nullable(),
});
export type FalseAnswersJob = z.infer<typeof falseAnswersJobSchema>;

const tidy = (text: string) => text.normalize("NFKC").replace(/\s+/g, " ").trim();
/** Accents and signs can be the whole difference between two answers, so they count. */
const answerKey = (text: string) => tidy(text).toLowerCase().replace(/\.$/, "");
const questionKey = (text: string) =>
  answerKey(text.normalize("NFKD").replace(/\p{M}+/gu, "")).replace(/[\s?]+/g, "");

/** A correct answer this much longer than every false one gives itself away. */
const TELLING = { ratio: 1.4, characters: 12 } as const;

function isGivenAway(correct: string, wrong: readonly string[]): boolean {
  const longest = Math.max(...wrong.map((answer) => answer.length));
  return correct.length > longest * TELLING.ratio && correct.length > longest + TELLING.characters;
}

/** A question without an end was cut off, often at a quotation mark. */
const HAS_END = /[?.!:…]["'”“’»)]*$/;

/** Answers that point at the others, which makes no sense once they are mixed. */
const ABOUT_OTHERS =
  /^(all|none|both|neither) (of|the|answers?)\b|\b(above|below)\b.*\b(correct|true|false)\b|^(alle|keine|keiner|keines|beide)( der| die)? (genannten|antworten|oben|aussagen|davon)\b|^keine davon\b/i;

/** The usable texts of a list: within the limit, each once, none about the other answers. */
function usableAnswers(raw: unknown, taken: ReadonlySet<string> = new Set()): string[] {
  const seen = new Set(taken);
  return (Array.isArray(raw) ? raw : []).flatMap((entry) => {
    const text = typeof entry === "string" ? tidy(entry) : "";
    const isUsable =
      text !== "" &&
      text.length <= QUESTION_LIMITS.answer &&
      !ABOUT_OTHERS.test(text) &&
      !seen.has(answerKey(text));
    if (!isUsable) {
      return [];
    }
    seen.add(answerKey(text));
    return [text];
  });
}

/**
 * The usable questions of the model's answer: complete, with enough false answers, none that is
 * both correct and false, no correct answer that stands out by its length, in no script the
 * request does not use, and none the skill already has.
 */
export function normaliseQuestionDrafts(
  raw: unknown,
  known: readonly string[],
  requestText = "",
): QuestionDraft[] {
  const isLatin = !OTHER_SCRIPT.test(requestText);
  const parsed = z
    .object({
      questions: z.array(
        z
          .object({ question: z.string(), correct_answer: z.unknown(), false_answers: z.unknown() })
          .nullable(),
      ),
    })
    .safeParse(raw);
  const seen = new Set(known.map(questionKey));
  const drafts: QuestionDraft[] = [];
  for (const entry of parsed.data?.questions ?? []) {
    const text = tidy(entry?.question ?? "");
    const correct = usableAnswers([entry?.correct_answer]);
    const wrong = usableAnswers(entry?.false_answers);
    const correctKeys = new Set(correct.map(answerKey));
    const isContradicting = wrong.some((answer) => correctKeys.has(answerKey(answer)));
    const isMixed = isLatin && OTHER_SCRIPT.test([text, ...correct, ...wrong].join(" "));
    const isUsable =
      HAS_END.test(text) &&
      text.length <= QUESTION_LIMITS.text &&
      !isMixed &&
      correct.length > 0 &&
      wrong.length >= SUGGESTION_LIMITS.minFalse &&
      correct.length + wrong.length <= QUESTION_LIMITS.answers &&
      !isContradicting &&
      !isGivenAway(correct[0]!, wrong) &&
      !seen.has(questionKey(text));
    if (isUsable) {
      seen.add(questionKey(text));
      drafts.push({
        text,
        answers: [
          ...correct.map((answer) => ({ text: answer, correct: true })),
          ...wrong.map((answer) => ({ text: answer, correct: false })),
        ],
      });
    }
  }
  return drafts.slice(0, SUGGESTION_LIMITS.questions);
}

/** The usable false answers of the model's answer for a question that has `answers`. */
export function normaliseFalseAnswers(
  raw: unknown,
  { text, answers }: { text: string; answers: readonly { text: string }[] },
): string[] {
  const parsed = z.object({ answers: z.unknown() }).safeParse(raw);
  const room = QUESTION_LIMITS.answers - answers.length;
  const isLatin = !OTHER_SCRIPT.test([text, ...answers.map((answer) => answer.text)].join(" "));
  return usableAnswers(
    parsed.data?.answers,
    new Set(answers.map((answer) => answerKey(answer.text))),
  )
    .filter((answer) => !(isLatin && OTHER_SCRIPT.test(answer)))
    .slice(0, Math.min(SUGGESTION_LIMITS.falseAnswers, room));
}

type Judgement = { sound: boolean; correct: Set<number> };

/** What the second judgement said of each question; it counts questions and answers from 1. */
function judgements(raw: unknown): Map<number, Judgement> {
  const position = z.number().int();
  const parsed = z
    .object({
      judgements: z.array(
        z.object({ question: position, sound: z.boolean(), correct: z.array(position) }),
      ),
    })
    .safeParse(raw);
  return new Map(
    (parsed.data?.judgements ?? []).map((entry) => [
      entry.question - 1,
      { sound: entry.sound, correct: new Set(entry.correct.map((answer) => answer - 1)) },
    ]),
  );
}

/** The questions the second judgement calls sound and whose every mark it confirms. */
export function confirmedDrafts(drafts: readonly QuestionDraft[], raw: unknown): QuestionDraft[] {
  const found = judgements(raw);
  return drafts.filter((draft, index) => {
    const judgement = found.get(index);
    return judgement !== undefined && judgement.sound && isRight(draft, judgement.correct);
  });
}

/**
 * The suggested answers of one question that the second judgement calls false too. `shown` are
 * all its answers as they were judged. A judgement that found nothing correct says nothing.
 */
export function confirmedFalse(
  shown: readonly string[],
  suggested: readonly string[],
  raw: unknown,
): string[] {
  const picked = judgements(raw).get(0)?.correct;
  return picked && picked.size > 0
    ? suggested.filter((answer) => !picked.has(shown.indexOf(answer)))
    : [];
}
