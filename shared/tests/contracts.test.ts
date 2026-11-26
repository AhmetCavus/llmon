import assert from "node:assert/strict";
import { test } from "node:test";
import { passwordProblems } from "../src/contracts.ts";
import {
  canManageAccount,
  formatBackupCode,
  loginRequestSchema,
  recoveryResetSchema,
} from "../src/account.ts";
import { LOCALES, preferredLocale } from "../src/locales/index.ts";
import { projectRepositoryUrl } from "../src/project.ts";

test("password rule mirrors Yappio", () => {
  assert.deepEqual(passwordProblems("short"), ["length", "special"]);
  assert.deepEqual(passwordProblems("longenough!"), ["special"]);
  assert.deepEqual(passwordProblems("long!enough#"), []);
});

test("second factor accepts authenticator and backup codes only", () => {
  const base = { email: "a@b.de", password: "x" };
  assert.equal(loginRequestSchema.parse({ ...base, code: "123 456" }).code, "123456");
  assert.equal(loginRequestSchema.parse({ ...base, code: "abcde-fghjk" }).code, "ABCDEFGHJK");
  assert.ok(!loginRequestSchema.safeParse({ ...base, code: "12345" }).success);
  assert.equal(formatBackupCode("ABCDEFGHJK"), "ABCDE-FGHJK");
});

test("reset tokens have a fixed shape", () => {
  assert.ok(recoveryResetSchema.safeParse({ token: "a".repeat(43), password: "x" }).success);
  assert.ok(!recoveryResetSchema.safeParse({ token: "short", password: "x" }).success);
});

test("only root manages admins, nobody manages root or themselves", () => {
  const root = { id: "r", role: "root" as const };
  const admin = { id: "a", role: "admin" as const };
  const other = { id: "b", role: "admin" as const };
  const user = { id: "u", role: "user" as const };
  assert.ok(canManageAccount(admin, user));
  assert.ok(!canManageAccount(admin, other));
  assert.ok(canManageAccount(root, admin));
  assert.ok(!canManageAccount(admin, root));
  assert.ok(!canManageAccount(admin, admin));
  assert.ok(!canManageAccount(user, { id: "v", role: "user" }));
});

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
