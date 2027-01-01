import assert from "node:assert/strict";
import { test } from "node:test";
import { isChoice, isRight, QUESTION_LIMITS, questionSaveSchema } from "../src/index.ts";

test("a question needs a text and a correct answer within the limits", () => {
  const right = { text: "yes", correct: true };
  const wrong = { text: "no", correct: false };
  const save = (text: string, answers: object[]) => questionSaveSchema.safeParse({ text, answers });
  const message = (text: string, answers: object[]) =>
    save(text, answers).error?.issues[0]?.message;
  assert.deepEqual(save(" What? ", [right]).data, {
    text: "What?",
    answers: [right],
    skillId: null,
  });
  assert.equal(message(" ", [right]), "required");
  assert.equal(message("What?", []), "no_correct_answer");
  assert.equal(message("What?", [wrong, wrong]), "no_correct_answer");
  assert.equal(message("What?", [right, { ...wrong, text: "" }]), "required");
  const { text, answers, answer } = QUESTION_LIMITS;
  assert.equal(message("x".repeat(text + 1), [right]), "too_long");
  assert.equal(message("a", [{ ...right, text: "x".repeat(answer + 1) }]), "too_long");
  assert.equal(save("a", Array(answers).fill(right)).success, true);
  assert.equal(message("a", Array(answers + 1).fill(right)), "too_many");
});

test("only all correct answers and no false one are right", () => {
  const several = {
    answers: [
      { text: "a", correct: true },
      { text: "b", correct: false },
      { text: "c", correct: true },
    ],
  };
  assert.equal(isRight(several, new Set([0, 2])), true);
  assert.equal(isRight(several, new Set([0])), false);
  assert.equal(isRight(several, new Set([0, 1, 2])), false);
  assert.equal(isRight(several, new Set()), false);
  assert.equal(isChoice(several), true);
  assert.equal(isChoice({ answers: [{ text: "a", correct: true }] }), false);
});
