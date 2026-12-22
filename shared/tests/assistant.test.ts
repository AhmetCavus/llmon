import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ASSISTANT_LIMITS,
  assistantRequestSchema,
  cleanLine,
  cleanText,
  localIntent,
  takeSentences,
} from "../src/assistant.ts";

test("assistant requests take assma's parameters with llmon's pages and services", () => {
  const parsed = assistantRequestSchema.parse({
    message: "  Make Kotlin a learning goal ",
    view: { page: "profile" },
    services: ["set_skill_status", "add_skill", "set_skill_status"],
  });
  assert.equal(parsed.message, "Make Kotlin a learning goal");
  assert.equal(parsed.locale, "en");
  assert.equal(parsed.voice, false);
  assert.deepEqual(parsed.view, { page: "profile", briefId: null });
  for (const page of ["roles", "knowledge", "projects", "experience"]) {
    assert.equal(assistantRequestSchema.parse({ message: "hi", view: { page } }).view.page, page);
  }
  // Builds from before the Profile view send "skills"; it means the Skills page.
  assert.equal(
    assistantRequestSchema.parse({ message: "hi", view: { page: "skills" } }).view.page,
    "profile",
  );
  assert.deepEqual(parsed.services, ["set_skill_status", "add_skill"], "services kept once");
  assert.deepEqual(parsed.context, { today: null, plan: null, period: null });
  assert.deepEqual(parsed.history, []);

  const invalid = [
    { message: "", view: { page: "skills" } },
    { message: "x".repeat(ASSISTANT_LIMITS.message + 1), view: { page: "skills" } },
    { message: "hi", view: { page: "skillz" } },
    { message: "hi", view: { page: "brief", briefId: "nope" } },
    { message: "hi", view: { page: "skills" }, services: ["revise_email"] },
    { message: "hi", view: { page: "skills" }, context: { today: "2026-02-30" } },
    {
      message: "hi",
      view: { page: "progress" },
      context: { period: { unit: "year", from: "2026-11-01" } },
    },
    {
      message: "hi",
      view: { page: "progress" },
      context: { period: { unit: "month", from: "2026-11-31" } },
    },
    {
      message: "hi",
      view: { page: "skills" },
      history: Array.from({ length: ASSISTANT_LIMITS.history + 1 }, () => ({
        role: "user",
        content: "a",
      })),
    },
  ];
  for (const input of invalid) {
    assert.equal(assistantRequestSchema.safeParse(input).success, false, JSON.stringify(input));
  }
});

test("short commands run without the model, in both languages", () => {
  assert.deepEqual(localIntent("Open the Education Plan"), {
    kind: "navigate",
    target: "education",
  });
  assert.deepEqual(localIntent("Zeig meine Fähigkeiten!"), { kind: "navigate", target: "profile" });
  assert.deepEqual(localIntent("Open my roles"), { kind: "navigate", target: "roles" });
  assert.deepEqual(localIntent("Zeig mein Wissen"), { kind: "navigate", target: "knowledge" });
  assert.deepEqual(localIntent("Open my knowledge"), { kind: "navigate", target: "knowledge" });
  assert.deepEqual(localIntent("Zeig meine Projekte"), { kind: "navigate", target: "projects" });
  assert.deepEqual(localIntent("Erfahrung"), { kind: "navigate", target: "experience" });
  assert.deepEqual(localIntent("Open my profile"), { kind: "navigate", target: "profile" });
  assert.deepEqual(localIntent("Lernplan"), { kind: "navigate", target: "education" });
  assert.deepEqual(localIntent("fortschritt"), { kind: "navigate", target: "progress" });
  assert.deepEqual(localIntent("dark mode"), { kind: "theme" });
  assert.deepEqual(localIntent("Chat leeren"), { kind: "clear" });
  assert.equal(localIntent("What should I study next on my education plan today?"), null);
  assert.equal(localIntent("Make Kotlin a learning goal"), null);
});

test("replies are cleaned and split into sentences for reading aloud", () => {
  assert.equal(cleanLine("  Kotlin\u0000  Multiplatform\n", 60), "Kotlin Multiplatform");
  assert.equal(cleanText("One.\r\n\r\n\r\n​Two.", 100), "One.\n\nTwo.");
  assert.equal(cleanLine(42, 10), "");
  assert.deepEqual(takeSentences("Kotlin is next. It is on Monday at 18:00. Then"), {
    sentences: ["Kotlin is next.", "It is on Monday at 18:00."],
    rest: "Then",
  });
  assert.deepEqual(takeSentences("Version 2.0 is out"), {
    sentences: [],
    rest: "Version 2.0 is out",
  });
});

test("the plan builder can share its preview and offer a revision", () => {
  const parsed = assistantRequestSchema.parse({
    message: "too much reading",
    view: { page: "education" },
    services: ["revise_plan"],
    context: {
      today: "2026-11-28",
      plan: {
        goal: "Rust",
        weekGoal: "Ship a CLI",
        strategy: { kind: "certification" },
        sessions: [{ title: "Read the book", minutes: 90 }],
      },
    },
  });
  assert.deepEqual(parsed.services, ["revise_plan"]);
  assert.deepEqual(parsed.context.plan?.strategy?.certifications, []);
  assert.equal(parsed.context.plan?.sessions[0]?.deliverable, "");
  assert.equal(
    assistantRequestSchema.parse({ message: "hi", view: { page: "education" } }).context.plan,
    null,
  );
  assert.equal(
    assistantRequestSchema.safeParse({
      message: "hi",
      view: { page: "education" },
      context: {
        plan: {
          goal: "Rust",
          sessions: Array.from({ length: 8 }, () => ({ title: "x", minutes: 30 })),
        },
      },
    }).success,
    false,
  );
});
