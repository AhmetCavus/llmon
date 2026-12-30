import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cardColor,
  CARD_LIMITS,
  cardEntries,
  cardsCreateSchema,
  parseCards,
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

test("each card hides the chosen side, or one at random", () => {
  const cards = [1, 2, 3, 4];
  assert.deepEqual(
    cardEntries(cards, "term"),
    cards.map((card) => ({ card, hidden: "term" })),
  );
  let flip = 0;
  const mixed = cardEntries(cards, "mixed", () => (flip++ % 2 ? 0.9 : 0.1));
  assert.deepEqual(
    mixed.map(({ hidden }) => hidden),
    ["term", "description", "term", "description"],
  );
});
