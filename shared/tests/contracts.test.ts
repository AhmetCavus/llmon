import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCALES, preferredLocale } from "../src/locales/index.ts";
import { projectRepositoryUrl } from "../src/project.ts";

test("project repository link must be https", () => {
  assert.equal(projectRepositoryUrl(""), null);
  assert.equal(projectRepositoryUrl(undefined), null);
  assert.equal(projectRepositoryUrl("http://github.com/x"), null);
  assert.equal(projectRepositoryUrl("not a url"), null);
  assert.equal(
    projectRepositoryUrl(" https://github.com/yappai/llmon "),
    "https://github.com/yappai/llmon",
  );
});

test("locales share every key", () => {
  const { de, en } = LOCALES;
  const keys = (value: object, prefix = ""): string[] =>
    Object.entries(value).flatMap(([key, child]) =>
      child && typeof child === "object" && !Array.isArray(child)
        ? keys(child, `${prefix}${key}.`)
        : [`${prefix}${key}`],
    );
  assert.deepEqual(keys(de).sort(), keys(en).sort());
  assert.equal(de.landing.steps.length, en.landing.steps.length);
  assert.deepEqual(
    de.landing.demos.map((demo) => demo.id),
    en.landing.demos.map((demo) => demo.id),
  );
  assert.equal(preferredLocale(["de-DE", "en"]), "de");
  assert.equal(preferredLocale(["tr-TR"]), "en");
});
