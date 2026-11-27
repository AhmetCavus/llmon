import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCALES } from "../src/locales/index.ts";
import {
  cleanSuggestions,
  httpsUrl,
  isPlausibleToday,
  nextSession,
  normalisePlanAnswer,
  overlaps,
  placeSessions,
  planApplySchema,
  planPreviewInputSchema,
  planPriority,
  PLAN_LIMITS,
  prioritySessions,
  sessionCount,
  sessionCreateSchema,
  sessionState,
  sessionUpdateSchema,
  splitBudget,
  templateWording,
  weekOf,
  type Slot,
} from "../src/plans.ts";

test("every allowed budget splits into sessions of 15–120 minutes that add up", () => {
  for (
    let budget = PLAN_LIMITS.minBudget;
    budget <= PLAN_LIMITS.maxBudget;
    budget += PLAN_LIMITS.budgetStep
  ) {
    const parts = splitBudget(budget);
    assert.equal(parts.length, sessionCount(budget));
    assert.equal(
      parts.reduce((sum, part) => sum + part, 0),
      budget,
      `${budget}: ${parts}`,
    );
    for (const part of parts) {
      assert.ok(part >= PLAN_LIMITS.minPart && part <= PLAN_LIMITS.maxPart, `${budget}: ${parts}`);
    }
    assert.ok(parts.length <= PLAN_LIMITS.planSessions);
  }
  assert.deepEqual(splitBudget(180), [90, 90]);
  assert.deepEqual(splitBudget(60), [60]);
  assert.deepEqual(splitBudget(105), [50, 55]);
});

test("the week runs Monday to Sunday across month and year ends", () => {
  assert.deepEqual(weekOf("2026-11-27"), [
    "2026-11-23",
    "2026-11-24",
    "2026-11-25",
    "2026-11-26",
    "2026-11-27",
    "2026-11-28",
    "2026-11-29",
  ]);
  assert.deepEqual(weekOf("2026-12-31"), [
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ]);
  assert.equal(weekOf("2027-01-03")[0], "2026-12-28", "Sunday belongs to the week before");
  assert.deepEqual(weekOf("2026-03-02").slice(0, 1), ["2026-03-02"]);
  assert.equal(weekOf("2028-02-28")[1], "2028-02-29", "leap day");
});

test("today is accepted within one day of the server's date", () => {
  const server = new Date("2026-11-27T23:30:00Z");
  assert.ok(isPlausibleToday("2026-11-28", server));
  assert.ok(isPlausibleToday("2026-11-26", server));
  assert.ok(!isPlausibleToday("2026-11-29", server));
  assert.ok(!isPlausibleToday("2026-11-25", server));
});

test("a mandatory brief requirement behind a goal gives High priority", () => {
  assert.equal(planPriority([{ mandatory: false }, { mandatory: true }]), "high");
  assert.equal(planPriority([{ mandatory: false }]), "normal");
  assert.equal(planPriority([]), "normal");
});

test("inputs: budgets, times, days and sessions that cross midnight", () => {
  const base = { today: "2026-11-27", now: "10:00", skillId: "a".repeat(24) };
  assert.ok(planPreviewInputSchema.safeParse({ ...base, minutes: 180 }).success);
  for (const minutes of [15, 615, 100]) {
    assert.ok(!planPreviewInputSchema.safeParse({ ...base, minutes }).success, String(minutes));
  }
  assert.ok(
    !planPreviewInputSchema.safeParse({ ...base, minutes: 60, today: "2026-02-30" }).success,
  );
  const session = {
    today: "2026-11-27",
    skillId: "a".repeat(24),
    title: "Practise",
    date: "2026-11-28",
    start: "23:00",
    minutes: 60,
  };
  assert.ok(sessionCreateSchema.safeParse(session).success);
  assert.ok(!sessionCreateSchema.safeParse({ ...session, start: "23:30" }).success);
  assert.ok(!sessionCreateSchema.safeParse({ ...session, minutes: 481 }).success);
  assert.ok(!sessionCreateSchema.safeParse({ ...session, start: "24:00" }).success);
  const update = { today: "2026-11-27", date: "2026-11-27", start: "20:00", priority: "low" };
  assert.ok(sessionUpdateSchema.safeParse({ ...update, minutes: 240, done: true }).success);
  assert.ok(!sessionUpdateSchema.safeParse({ ...update, minutes: 241, done: true }).success);
});

const at = (date: string, start: string, minutes: number): Slot => ({ date, start, minutes });

test("placement starts after now, within 09:00–21:00 on a 30-minute grid", () => {
  // Friday 27 November, 10:10: today from 10:30 on.
  const placed = placeSessions([{ minutes: 45 }], [], { today: "2026-11-27", now: "10:10" });
  assert.deepEqual(placed, { full: false, slots: [at("2026-11-27", "10:30", 45)] });
  const early = placeSessions([{ minutes: 45 }], [], { today: "2026-11-27", now: "06:00" });
  assert.deepEqual(early, { full: false, slots: [at("2026-11-27", "09:00", 45)] });
  // After 20:15 nothing fits today; Saturday morning is next.
  const late = placeSessions([{ minutes: 60 }], [], { today: "2026-11-27", now: "20:15" });
  assert.deepEqual(late, { full: false, slots: [at("2026-11-28", "09:00", 60)] });
  for (const slot of (
    placeSessions(
      splitBudget(600).map((minutes) => ({ minutes })),
      [],
      { today: "2026-11-23", now: "08:00" },
    ) as {
      slots: Slot[];
    }
  ).slots) {
    const [hours, minutes] = slot.start.split(":").map(Number);
    const start = hours! * 60 + minutes!;
    assert.equal(start % 30, 0);
    assert.ok(start >= 9 * 60 && start + slot.minutes <= 21 * 60);
  }
});

test("placement spreads across days and never overlaps", () => {
  const existing = [at("2026-11-26", "09:00", 600)];
  const placed = placeSessions(
    [{ minutes: 90 }, { minutes: 90 }, { minutes: 90 }, { minutes: 90 }, { minutes: 90 }],
    existing,
    { today: "2026-11-26", now: "08:00" },
  );
  assert.ok(!placed.full);
  const slots = placed.full ? [] : placed.slots;
  // Thursday 09:00–19:00 is taken; 19:00–20:30 still fits; then Fri, Sat, Sun; then a second
  // session on Thursday is impossible, so Friday gets the fifth after its first.
  assert.deepEqual(slots, [
    at("2026-11-26", "19:00", 90),
    at("2026-11-27", "09:00", 90),
    at("2026-11-28", "09:00", 90),
    at("2026-11-29", "09:00", 90),
    at("2026-11-27", "10:30", 90),
  ]);
  for (const [index, slot] of slots.entries()) {
    assert.equal(
      overlaps(slot, [...existing, ...slots.filter((_, other) => other !== index)]),
      null,
    );
  }
});

test("a busy evening: the session goes before or after the taken time", () => {
  const sunday = { today: "2026-11-29", now: "08:00" };
  // Only Sunday is left. 09:00–18:00 and 18:00–19:30 are taken: 19:30 is the first free slot.
  const evening = placeSessions(
    [{ minutes: 45 }],
    [at("2026-11-29", "09:00", 540), at("2026-11-29", "18:00", 90)],
    sunday,
  );
  assert.deepEqual(evening, { full: false, slots: [at("2026-11-29", "19:30", 45)] });
  // With the evening taken from 18:00, it goes into the free time before.
  const before = placeSessions(
    [{ minutes: 45 }],
    [at("2026-11-29", "09:00", 480), at("2026-11-29", "18:00", 180)],
    sunday,
  );
  assert.deepEqual(before, { full: false, slots: [at("2026-11-29", "17:00", 45)] });
});

test("the week is full when a session does not fit", () => {
  const sunday = { today: "2026-11-29", now: "19:10" };
  assert.deepEqual(placeSessions([{ minutes: 90 }], [], sunday), {
    full: false,
    slots: [at("2026-11-29", "19:30", 90)],
  });
  assert.deepEqual(placeSessions([{ minutes: 90 }, { minutes: 60 }], [], sunday), { full: true });
  assert.deepEqual(placeSessions([{ minutes: 120 }], [], sunday), { full: true });
});

test("overlaps names the conflicting session and ignores the session itself", () => {
  const others = [
    { id: "1", title: "Camera adapter", ...at("2026-11-26", "18:00", 90) },
    { id: "2", title: "Docs", ...at("2026-11-28", "10:00", 45) },
  ];
  assert.equal(overlaps(at("2026-11-26", "19:00", 30), others)?.title, "Camera adapter");
  assert.equal(overlaps(at("2026-11-26", "19:30", 30), others), null, "touching is fine");
  assert.equal(overlaps(at("2026-11-26", "17:30", 30), others), null);
  assert.equal(overlaps({ id: "1", ...at("2026-11-26", "18:30", 90) }, others), null);
});

const TEMPLATE = LOCALES.en.plan.template;
const goal = { name: "Kotlin Multiplatform", outcome: "" };

test("the template ends with the goal's outcome or a demo", () => {
  const wording = templateWording(TEMPLATE, goal, 3);
  assert.deepEqual(
    wording.map((entry) => entry.title),
    [
      "Work through a Kotlin Multiplatform example",
      "Practise Kotlin Multiplatform on a small task",
      "Build a small Kotlin Multiplatform demo",
    ],
  );
  assert.equal(
    templateWording(TEMPLATE, { ...goal, outcome: "Ship the camera demo" }, 1)[0]!.title,
    "Ship the camera demo",
  );
  assert.equal(templateWording(LOCALES.de.plan.template, goal, 7).length, 7);
});

test("an empty or unreadable answer gives the template", () => {
  const template = templateWording(TEMPLATE, goal, 2);
  for (const raw of [null, "text", {}, { sessions: [] }, { sessions: [{ title: "  " }, 3] }]) {
    const plan = normalisePlanAnswer(raw, template);
    assert.equal(plan.source, "template");
    assert.deepEqual(plan.sessions, template);
    assert.deepEqual(plan.resources, []);
  }
});

test("missing titles are filled per slot; text is trimmed and limited", () => {
  const template = templateWording(TEMPLATE, goal, 3);
  const plan = normalisePlanAnswer(
    {
      sessions: [
        { title: "  Define the   shared camera contract ", outcome: "" },
        { title: "", outcome: "ignored" },
        { title: "x".repeat(200), outcome: "y".repeat(400) },
        { title: "One too many", outcome: "" },
      ],
    },
    template,
  );
  assert.equal(plan.source, "model");
  assert.equal(plan.sessions.length, 3, "the session count always equals the drafts");
  assert.equal(plan.sessions[0]!.title, "Define the shared camera contract");
  assert.equal(plan.sessions[0]!.outcome, template[0]!.outcome);
  assert.deepEqual(plan.sessions[1], template[1]);
  assert.equal(plan.sessions[2]!.title.length, PLAN_LIMITS.title);
  assert.equal(plan.sessions[2]!.outcome.length, PLAN_LIMITS.outcome);
  const short = normalisePlanAnswer({ sessions: [{ title: "Only one" }] }, template);
  assert.equal(short.sessions.length, 3);
});

test("suggestions need an https link, a provider and a reason, each link once", () => {
  const valid = {
    title: "Use platform-specific APIs",
    provider: "Kotlin documentation",
    url: "https://kotlinlang.org/docs/multiplatform/multiplatform-connect-to-apis.html",
    why: "Shows how shared code calls the camera.",
  };
  const suggestions = cleanSuggestions({
    resources: [
      valid,
      {
        ...valid,
        url: "https://KOTLINLANG.org/docs/multiplatform/multiplatform-connect-to-apis.html",
      },
      { ...valid, url: "http://example.com/a" },
      { ...valid, url: "https://localhost/a" },
      { ...valid, url: "https://user:pw@example.com/a" },
      { ...valid, url: "javascript:alert(1)" },
      { ...valid, url: "https://example.com/b", provider: " " },
      { ...valid, url: "https://example.com/c", why: "" },
      { ...valid, url: "https://example.com/d" },
      { ...valid, url: "https://example.com/e" },
      { ...valid, url: "https://example.com/f" },
      { ...valid, url: "https://example.com/g" },
    ],
    certificates: [
      { ...valid, title: "HL7 FHIR Foundational", url: "https://www.hl7.org/certification/" },
    ],
  });
  assert.deepEqual(
    suggestions.map((entry) => [entry.kind, new URL(entry.url).pathname]),
    [
      ["resource", "/docs/multiplatform/multiplatform-connect-to-apis.html"],
      ["resource", "/d"],
      ["resource", "/e"],
      ["resource", "/f"],
      ["certificate", "/certification/"],
    ],
  );
  assert.equal(httpsUrl("https://example.com/" + "a".repeat(600)), null);
  const plan = normalisePlanAnswer(
    { sessions: [{ title: "Practise" }], resources: [valid] },
    templateWording(TEMPLATE, goal, 1),
  );
  assert.equal(plan.resources.length, 1);
});

test("apply accepts only bounded sessions and valid suggestions", () => {
  const session = {
    title: "Practise",
    outcome: "",
    date: "2026-11-27",
    start: "10:00",
    minutes: 90,
    priority: "normal",
  };
  const input = {
    today: "2026-11-27",
    skillId: "a".repeat(24),
    source: "model",
    sessions: [session],
  };
  assert.ok(planApplySchema.safeParse(input).success);
  assert.ok(!planApplySchema.safeParse({ ...input, sessions: [] }).success);
  assert.ok(
    !planApplySchema.safeParse({ ...input, sessions: [{ ...session, minutes: 10 }] }).success,
  );
  assert.ok(
    !planApplySchema.safeParse({
      ...input,
      resources: [{ kind: "resource", title: "x", provider: "y", why: "z", url: "http://a.b" }],
    }).success,
  );
});

test("what the plan shows: state, priorities and the next session", () => {
  const sessions = [
    { date: "2026-11-24", start: "18:00", minutes: 45, priority: "normal" as const, done: true },
    { date: "2026-11-26", start: "18:00", minutes: 90, priority: "normal" as const, done: false },
    { date: "2026-11-28", start: "10:00", minutes: 45, priority: "high" as const, done: false },
    { date: "2026-11-25", start: "10:00", minutes: 45, priority: "low" as const, done: false },
  ];
  assert.deepEqual(
    sessions.map((session) => sessionState(session, "2026-11-26")),
    ["complete", "today", "scheduled", "past"],
  );
  assert.deepEqual(
    prioritySessions(sessions).map((session) => session.date),
    ["2026-11-28", "2026-11-26", "2026-11-25"],
  );
  assert.equal(nextSession(sessions, "2026-11-26", "12:00")?.date, "2026-11-26");
  assert.equal(nextSession(sessions, "2026-11-26", "19:30")?.date, "2026-11-28");
  assert.equal(nextSession(sessions, "2026-11-29", "08:00"), null);
});
