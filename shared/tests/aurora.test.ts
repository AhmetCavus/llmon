import assert from "node:assert/strict";
import { test } from "node:test";
import { AURORA_STOPS, auroraStops } from "../src/index.js";

test("auroraStops: one goal fills every stop, and no goal is lime", () => {
  assert.deepEqual(auroraStops(["teal"]), Array(AURORA_STOPS).fill("teal"));
  assert.deepEqual(auroraStops([]), Array(AURORA_STOPS).fill("lime"));
});

test("auroraStops: spreads several colours in order, and every one shows", () => {
  assert.deepEqual(auroraStops(["coral", "sky"]), [
    ...Array(4).fill("coral"),
    ...Array(4).fill("sky"),
  ]);
  const five = ["coral", "amber", "lime", "teal", "sky"] as const;
  assert.deepEqual([...new Set(auroraStops(five))], [...five]);
});
