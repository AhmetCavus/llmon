import assert from "node:assert/strict";
import { test } from "node:test";
import { cardSaveSchema, normaliseIdeas } from "../src/index.ts";

test("ideas keep the limit, each once and at most three", () => {
  assert.deepEqual(
    normaliseIdeas({ ideas: [" Peas ", "peas", 7, "", "x".repeat(121), "Box"] }, "Pod"),
    ["Peas", "Box"],
  );
  assert.equal(normaliseIdeas({ ideas: ["a", "b", "c", "d"] }, "Pod").length, 3);
  assert.deepEqual(normaliseIdeas(null, "Pod"), []);
  assert.deepEqual(normaliseIdeas({ ideas: "Peas" }, "Pod"), []);
});

test("an idea that slips into another script is dropped, unless the card uses one", () => {
  const ideas = ["Eine Taste, die 早已 gedrückt ist", "Größe zählt – 3 × täglich"];
  assert.deepEqual(normaliseIdeas({ ideas }, "Idempotenz"), [ideas[1]]);
  assert.equal(normaliseIdeas({ ideas }, "冪等").length, 2);
});

test("a card keeps, sets or removes its memory line", () => {
  const save = (scene?: object | null) =>
    cardSaveSchema.safeParse({
      term: "Pod",
      description: "Unit",
      ...(scene !== undefined && { scene }),
    });
  assert.equal("scene" in save().data!, false, "not mentioned, so left as it is");
  assert.equal(save(null).data?.scene, null);
  assert.deepEqual(save({ line: " Peas " }).data?.scene, { line: "Peas" });
  assert.equal(save({ line: " " }).success, false);
  assert.equal(save({ line: "x".repeat(121) }).success, false);
});
