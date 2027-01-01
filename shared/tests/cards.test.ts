import assert from "node:assert/strict";
import { test } from "node:test";
import {
  answeredCard,
  answerRound,
  cardColor,
  CARD_LIMITS,
  cardsCreateSchema,
  isChoice,
  isRight,
  nextQuestion,
  nextQuestions,
  parseCards,
  QUESTION_LIMITS,
  reviewedCard,
  startRound,
  type CardQuestion,
  type QuestionState,
} from "../src/index.ts";

const TODAY = "2026-12-28";

test("cards need a key and a description within their limits", () => {
  const create = (...cards: object[]) => cardsCreateSchema.safeParse({ today: TODAY, cards });
  const card = { term: " Pod ", description: " smallest unit " };
  assert.deepEqual(create(card).data?.cards[0], {
    term: "Pod",
    description: "smallest unit",
    skillId: null,
    experienceId: null,
    color: null,
  });
  assert.equal(create({ ...card, color: "amber" }).data?.cards[0]?.color, "amber");
  assert.equal(create({ ...card, color: "pink" }).success, false);
  assert.equal(create().success, false);
  assert.equal(create({ ...card, term: " " }).success, false);
  assert.equal(create({ ...card, description: "" }).success, false);
  assert.equal(create({ ...card, term: "x".repeat(CARD_LIMITS.term + 1) }).success, false);
  assert.equal(create(...Array(CARD_LIMITS.batch + 1).fill(card)).success, false);
});

test("a card has its own colour, else its skill's, else none", () => {
  const skills = [{ id: "s1", color: "violet" as const }];
  assert.equal(cardColor({ color: null, skillId: "s1" }, skills), "violet");
  assert.equal(cardColor({ color: "amber", skillId: "s1" }, skills), "amber");
  assert.equal(cardColor({ color: null, skillId: "gone" }, skills), null);
  assert.equal(cardColor({ color: null, skillId: null }, skills), null);
});

test("a known card is due after 1, 3, 7, 16 and 35 days, a missed one tomorrow", () => {
  let card = { box: 0, due: TODAY };
  const dates: string[] = [];
  for (let round = 0; round < 6; round += 1) {
    card = reviewedCard(card, true, card.due);
    dates.push(card.due);
  }
  assert.deepEqual(dates, [
    "2026-12-29",
    "2027-01-01",
    "2027-01-08",
    "2027-01-24",
    "2027-02-28",
    "2027-04-04",
  ]);
  assert.equal(card.box, 5);
  assert.deepEqual(reviewedCard(card, false, TODAY), { box: 0, due: "2026-12-29" });
});

test("a card that is not due does not move up, so a missed one stays due tomorrow", () => {
  const early = { box: 2, due: "2027-01-02" };
  assert.deepEqual(reviewedCard(early, true, TODAY), early);
  assert.deepEqual(reviewedCard(early, false, TODAY), { box: 0, due: "2026-12-29" });
  const missed = reviewedCard({ box: 3, due: TODAY }, false, TODAY);
  assert.deepEqual(reviewedCard(missed, true, TODAY), { box: 0, due: "2026-12-29" });
  assert.deepEqual(
    reviewedCard({ box: 1, due: "2026-12-01" }, true, TODAY),
    { box: 2, due: "2026-12-31" },
    "an overdue card counts from today",
  );
});

test("pasted lines become cards; what cannot be read is returned", () => {
  assert.deepEqual(
    parseCards(
      "Pod – smallest unit\r\n\n kubectl get\tlists: resources\nNode: a machine - or VM\njust a word\nstate-of-the-art thing",
    ),
    {
      cards: [
        { term: "Pod", description: "smallest unit" },
        { term: "kubectl get", description: "lists: resources" },
        { term: "Node: a machine", description: "or VM" },
      ],
      rest: ["just a word", "state-of-the-art thing"],
    },
  );
  const long = parseCards(`a - ${"x".repeat(CARD_LIMITS.description + 1)}`);
  assert.equal(long.cards.length, 0);
  assert.equal(long.rest.length, 1);
  const many = parseCards(Array.from({ length: 101 }, (_, index) => `k${index}: v`).join("\n"));
  assert.equal(many.cards.length, 100);
  assert.deepEqual(many.rest, ["k100: v"]);
});

test("a missed card comes back until it is known, and is listed once", () => {
  let round = startRound(["a", "b", "c"], "description", () => 0.999);
  assert.deepEqual(
    round.queue.map((entry) => entry.card),
    ["a", "b", "c"],
  );
  round = answerRound(round, false);
  round = answerRound(round, true);
  round = answerRound(round, true);
  assert.deepEqual(
    round.queue.map((entry) => entry.card),
    ["a"],
  );
  round = answerRound(answerRound(round, false), true);
  assert.equal(round.queue.length, 0);
  assert.equal(round.total, 3);
  assert.deepEqual(
    round.missed.map((entry) => entry.card),
    ["a"],
  );
  assert.equal(answerRound(round, true), round, "an ended round stays as it is");
});

test("a round holds every card once, in another order, hiding the chosen side", () => {
  const cards = [1, 2, 3, 4, 5, 6];
  const shuffled = startRound(cards, "term", () => 0);
  assert.notDeepEqual(
    shuffled.queue.map((entry) => entry.card),
    cards,
  );
  assert.deepEqual(shuffled.queue.map((entry) => entry.card).sort(), cards);
  assert.ok(shuffled.queue.every((entry) => entry.hidden === "term"));
  let flip = 0;
  const mixed = startRound(cards, "mixed", () => (flip++ % 2 ? 0.9 : 0.1));
  assert.deepEqual(
    new Set(mixed.queue.map((entry) => entry.hidden)),
    new Set(["term", "description"]),
  );
});

const question = (id: string, state: QuestionState = "open"): CardQuestion => ({
  id,
  text: `Question ${id}?`,
  answers: [
    { text: "yes", correct: true },
    { text: "no", correct: false },
  ],
  state,
});

test("a question needs a text and a correct answer within the limits", () => {
  const save = (...questions: object[]) =>
    cardsCreateSchema.safeParse({
      today: TODAY,
      cards: [{ term: "Pod", description: "unit", questions }],
    });
  const right = { text: "yes", correct: true };
  const wrong = { text: "no", correct: false };
  const message = (...questions: object[]) => save(...questions).error?.issues[0]?.message;
  assert.equal(
    save({ text: " What? ", answers: [right] }).data?.cards[0]?.questions?.[0]?.text,
    "What?",
  );
  assert.equal(save().success, true);
  assert.equal(message({ text: " ", answers: [right] }), "required");
  assert.equal(message({ text: "What?", answers: [] }), "no_correct_answer");
  assert.equal(message({ text: "What?", answers: [wrong, wrong] }), "no_correct_answer");
  assert.equal(message({ text: "What?", answers: [right, { ...wrong, text: "" }] }), "required");
  const { questions, text, answers, answer } = QUESTION_LIMITS;
  assert.equal(message({ text: "x".repeat(text + 1), answers: [right] }), "too_long");
  assert.equal(
    message({ text: "a", answers: [{ ...right, text: "x".repeat(answer + 1) }] }),
    "too_long",
  );
  assert.equal(message({ text: "a", answers: Array(answers + 1).fill(right) }), "too_many");
  const valid = { text: "a", answers: [right] };
  assert.equal(save(...Array(questions).fill(valid)).success, true);
  assert.equal(message(...Array(questions + 1).fill(valid)), "too_many");
});

test("an edited question keeps its id and state; new, unknown and repeated ids get their own", () => {
  let made = 0;
  const { answers } = question("a");
  const next = nextQuestions(
    [question("a", "known"), question("b", "missed")],
    [
      { id: "b", text: "Reworded?", answers },
      { text: "New?", answers },
      { id: "foreign", text: "Other?", answers },
      { id: "b", text: "Twice?", answers },
    ],
    () => `new-${++made}`,
  );
  assert.deepEqual(
    next.map(({ id, text, state }) => [id, text, state]),
    [
      ["b", "Reworded?", "missed"],
      ["new-1", "New?", "open"],
      ["new-2", "Other?", "open"],
      ["new-3", "Twice?", "open"],
    ],
  );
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

test("a card with questions moves up only when each was known", () => {
  let card = { box: 0, due: TODAY, questions: ["a", "b", "c"].map((id) => question(id)) };
  const asked: string[] = [];
  const dates: string[] = [];
  for (let day = 0; day < 4; day += 1) {
    const today = card.due;
    const next = nextQuestion(card, today)!;
    asked.push(next.id);
    card = answeredCard(card, next.id, true, today);
    dates.push(card.due);
  }
  assert.deepEqual(asked, ["a", "b", "c", "a"]);
  assert.deepEqual(dates, ["2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"]);
  assert.equal(card.box, 1);
  assert.deepEqual(
    card.questions.map(({ state }) => state),
    ["known", "open", "open"],
  );
});

test("one question follows the same dates as a card without questions", () => {
  let plain = { box: 0, due: TODAY };
  let asked = { box: 0, due: TODAY, questions: [question("a")] };
  for (const knew of [true, true, false, true, true, true]) {
    const today = plain.due;
    plain = reviewedCard(plain, knew, today);
    asked = answeredCard(asked, "a", knew, today);
    assert.deepEqual({ box: asked.box, due: asked.due }, plain);
  }
});

test("a missed question stays missed that day and is asked first the next", () => {
  const start = {
    box: 2,
    due: TODAY,
    questions: [question("a", "known"), question("b"), question("c")],
  };
  const missed = answeredCard(start, "b", false, TODAY);
  assert.deepEqual([missed.box, missed.due], [0, "2026-12-29"]);
  const corrected = answeredCard(missed, "b", true, TODAY);
  assert.deepEqual(corrected, missed, "known in the same round changes nothing");
  assert.equal(nextQuestion(corrected, TODAY)?.id, "c", "more practice today brings another one");
  assert.equal(nextQuestion(corrected, "2026-12-29")?.id, "b");
  const early = answeredCard(corrected, "c", true, TODAY);
  assert.equal(early.due, "2026-12-29", "practising ahead does not move the date");
  assert.equal(early.questions[2]?.state, "known");
  const done = answeredCard(early, "b", true, "2026-12-29");
  assert.deepEqual([done.box, done.due], [1, "2026-12-30"]);
  assert.ok(done.questions.every(({ state }) => state === "open"));
});

test("without waiting questions any is asked, and a round keeps its question", () => {
  const known = { due: TODAY, questions: [question("a", "known"), question("b", "known")] };
  assert.equal(nextQuestion(known, TODAY, () => 0.9)?.id, "b");
  assert.equal(nextQuestion({ due: TODAY, questions: [] }, TODAY), null);
  let round = startRound([known], "term", Math.random, () => known.questions[1]!);
  round = answerRound(round, false);
  assert.equal(round.queue[0]?.question?.id, "b");
  assert.equal(round.missed[0]?.question?.id, "b");
});
