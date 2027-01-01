import assert from "node:assert/strict";
import { test } from "node:test";
import {
  confirmedDrafts,
  confirmedFalse,
  falseAnswersRequestSchema,
  normaliseFalseAnswers,
  normaliseQuestionDrafts,
  questionSuggestRequestSchema,
} from "../src/index.ts";

const entry = (question: string, correct: unknown = "Right", wrong: unknown = ["No", "Never"]) => ({
  question,
  correct_answer: correct,
  false_answers: wrong,
});
const texts = (questions: unknown[], known: string[] = [], request = "") =>
  normaliseQuestionDrafts({ questions }, known, request).map((draft) => draft.text);

test("a drafted question becomes a question with marked answers", () => {
  assert.deepEqual(normaliseQuestionDrafts({ questions: [entry(" What\n is it? ")] }, []), [
    {
      text: "What is it?",
      answers: [
        { text: "Right", correct: true },
        { text: "No", correct: false },
        { text: "Never", correct: false },
      ],
    },
  ]);
  assert.deepEqual(normaliseQuestionDrafts(null, []), []);
  assert.deepEqual(normaliseQuestionDrafts({ questions: "none" }, []), []);
});

test("incomplete, contradicting, repeated and too long drafts are dropped", () => {
  const unusable = [
    entry(""),
    entry(`${"x".repeat(500)}?`),
    entry("Was versteht man unter „Aktiv"),
    entry("No correct answer?", ""),
    entry("One false answer?", "Right", ["No", " no "]),
    entry("Both at once?", "Right", ["right.", "No", "Never"]),
    entry("About the others?", "Right", ["No", "All of the above"]),
    entry("Über andere?", "Right", ["No", "Keine der genannten"]),
    entry("Long answer?", "x".repeat(301)),
    entry("what is  á POD?"),
    null,
  ];
  assert.deepEqual(texts([...unusable, entry("Fine?"), entry("fine ?")], ["What is a pod?"]), [
    "Fine?",
  ]);
  assert.equal(texts(["a", "b", "c", "d", "e", "f"].map((text) => entry(`${text}?`))).length, 5);
});

test("answers that differ only in accents or signs are different", () => {
  assert.deepEqual(texts([entry("Which one?", "está", ["esta", "ésta"])]), ["Which one?"]);
  assert.deepEqual(texts([entry("Which sign?", "C++", ["C", "C#"])]), ["Which sign?"]);
});

test("a correct answer that stands out by its length is dropped", () => {
  const long = "It keeps the rows and fills the others with NULL";
  assert.deepEqual(texts([entry("Telling?", long, ["It drops them", "It fails"])]), []);
  assert.deepEqual(
    texts([entry("Even?", long, ["It drops the rows and warns in the log", "No"])]),
    ["Even?"],
  );
});

test("a draft that slips into another script is dropped, unless the request uses one", () => {
  const mixed = [entry("Was ist 匹配?")];
  assert.deepEqual(texts(mixed, [], "SQL"), []);
  assert.equal(texts(mixed, [], "漢字").length, 1);
});

test("false answers are new, at most three and fit the question", () => {
  const question = { text: "What is shared?", answers: [{ text: "The network" }] };
  const suggest = (answers: unknown, of = question) => normaliseFalseAnswers({ answers }, of);
  assert.deepEqual(suggest(["the network.", "A", "a", 7, "None of these", "匹配", "B", "C", "D"]), [
    "A",
    "B",
    "C",
  ]);
  const almostFull = Array.from({ length: 19 }, (_, index) => ({ text: `Answer ${index}` }));
  assert.deepEqual(suggest(["A", "B"], { ...question, answers: almostFull }), ["A"]);
  assert.deepEqual(suggest("A"), []);
});

test("only questions both judgements agree on are kept", () => {
  const drafts = normaliseQuestionDrafts(
    { questions: ["a", "b", "c", "d", "e"].map((text) => entry(`${text}?`)) },
    [],
  );
  const judged = (question: number, correct: number[], sound = true) => ({
    question,
    reason: "",
    sound,
    correct,
  });
  const judgements = [judged(1, [1]), judged(2, [2]), judged(3, [1, 2]), judged(4, [1], false)];
  const kept = confirmedDrafts(drafts, { judgements }).map((draft) => draft.text);
  assert.deepEqual(kept, ["a?"], "wrong, more than one, unsound and unanswered are dropped");
  assert.deepEqual(confirmedDrafts(drafts, null), []);
});

test("only answers both judgements call false are kept", () => {
  const shown = ["B", "Right", "A"];
  const kept = (correct: number[]) =>
    confirmedFalse(shown, ["A", "B"], {
      judgements: [{ question: 1, reason: "", sound: true, correct }],
    });
  assert.deepEqual(kept([2]), ["A", "B"]);
  assert.deepEqual(kept([2, 3]), ["B"]);
  assert.deepEqual(kept([]), [], "nothing correct says nothing");
  assert.deepEqual(confirmedFalse(shown, ["A"], {}), []);
});

test("requests keep their limits, and false answers need a correct one", () => {
  const parse = (more: object) => questionSuggestRequestSchema.safeParse({ name: "SQL", ...more });
  assert.equal(parse({ topic: "x".repeat(200) }).success, true);
  assert.equal(parse({ topic: "x".repeat(201) }).success, false);
  assert.equal(parse({ name: " " }).success, false);
  const answers = (correct: boolean) =>
    falseAnswersRequestSchema.safeParse({ text: "What?", answers: [{ text: "A", correct }] });
  assert.equal(answers(true).success, true);
  assert.equal(answers(false).success, false);
});
