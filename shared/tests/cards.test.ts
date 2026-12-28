import assert from "node:assert/strict";
import { test } from "node:test";
import {
  answerRound,
  cardColor,
  CARD_LIMITS,
  cardsCreateSchema,
  parseCards,
  reviewedCard,
  startRound,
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
