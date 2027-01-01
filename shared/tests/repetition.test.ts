import assert from "node:assert/strict";
import { test } from "node:test";
import { answerRound, reviewed, startRound } from "../src/index.ts";

const TODAY = "2026-12-28";

test("what is known is due after 1, 3, 7, 16 and 35 days, a missed one tomorrow", () => {
  let item = { box: 0, due: TODAY };
  const dates: string[] = [];
  for (let round = 0; round < 6; round += 1) {
    item = reviewed(item, true, item.due);
    dates.push(item.due);
  }
  assert.deepEqual(dates, [
    "2026-12-29",
    "2027-01-01",
    "2027-01-08",
    "2027-01-24",
    "2027-02-28",
    "2027-04-04",
  ]);
  assert.equal(item.box, 5);
  assert.deepEqual(reviewed(item, false, TODAY), { box: 0, due: "2026-12-29" });
});

test("what is not due does not move up, so a missed one stays due tomorrow", () => {
  const early = { box: 2, due: "2027-01-02" };
  assert.deepEqual(reviewed(early, true, TODAY), early);
  assert.deepEqual(reviewed(early, false, TODAY), { box: 0, due: "2026-12-29" });
  const missed = reviewed({ box: 3, due: TODAY }, false, TODAY);
  assert.deepEqual(reviewed(missed, true, TODAY), { box: 0, due: "2026-12-29" });
  assert.deepEqual(
    reviewed({ box: 1, due: "2026-12-01" }, true, TODAY),
    { box: 2, due: "2026-12-31" },
    "an overdue item counts from today",
  );
});

test("what was missed comes back until it is known, and is listed once", () => {
  let round = startRound(["a", "b", "c"], () => 0.999);
  assert.deepEqual(round.queue, ["a", "b", "c"]);
  round = answerRound(answerRound(answerRound(round, false), true), true);
  assert.deepEqual(round.queue, ["a"]);
  round = answerRound(answerRound(round, false), true);
  assert.deepEqual(round, { queue: [], total: 3, missed: ["a"] });
  assert.equal(answerRound(round, true), round, "an ended round stays as it is");
});

test("a round holds everything once, in another order", () => {
  const items = [1, 2, 3, 4, 5, 6];
  const { queue } = startRound(items, () => 0);
  assert.notDeepEqual(queue, items);
  assert.deepEqual([...queue].sort(), items);
});
