import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { LlmonError } from "../src/platform/errors.ts";
import { ownedRecord } from "../src/platform/owned.ts";
import { RateLimiter } from "../src/platform/rateLimit.ts";

test("record lookups are always scoped to the signed-in account", () => {
  const id = "65f0c0ffee0000000000abcd";
  assert.deepEqual(ownedRecord("owner-a", id), { _id: id, ownerId: "owner-a" });
});

test("invalid ids answer like records that do not exist", () => {
  for (const id of ["not-an-id", "", undefined, { $ne: null }]) {
    assert.throws(
      () => ownedRecord("owner-a", id),
      (error: unknown) => error instanceof LlmonError && error.status === 404,
    );
  }
});

test("routers and controllers never reach a repository or model directly", () => {
  const source = new URL("../src/", import.meta.url);
  const files = readdirSync(source, { recursive: true, encoding: "utf8" }).filter((file) =>
    /\.(routes|controller)\.ts$/.test(file),
  );
  assert.ok(
    files.some((file) => file.startsWith("progress")),
    "the progress feature is checked",
  );
  for (const file of files) {
    const text = readFileSync(new URL(file, source), "utf8");
    assert.doesNotMatch(text, /from "[^"]*(\.repository|\/models\/)[^"]*"/, file);
  }
});

test("attempt limits count per key and reset after the window", () => {
  const limiter = new RateLimiter(2, 1000);
  assert.ok(limiter.allow("a", 0));
  assert.ok(limiter.allow("a", 10));
  assert.ok(!limiter.allow("a", 20));
  assert.ok(limiter.allow("b", 20), "other keys are unaffected");
  assert.ok(limiter.allow("a", 1001), "a new window starts");
  limiter.clear("a");
  assert.ok(limiter.allow("a", 1002) && limiter.allow("a", 1003));
});
