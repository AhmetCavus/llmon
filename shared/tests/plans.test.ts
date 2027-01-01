import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCALES } from "../src/locales/index.ts";
import {
  checkPlanSession,
  cleanSuggestions,
  fitSteps,
  freeFocusSchema,
  freeFocusStart,
  mergePlanAnswers,
  planDraftSchema,
  planProblems,
  readPlanAnswer,
  sessionSchema,
  httpsUrl,
  isPlausibleToday,
  nextSession,
  normalisePlanAnswer,
  overlaps,
  placeSessions,
  postponeSlots,
  planApplySchema,
  planPreviewInputSchema,
  planPriority,
  PLAN_LIMITS,
  prioritySessions,
  scheduledMinutes,
  sessionCount,
  sessionCreateSchema,
  sessionEvidenceSchema,
  sessionState,
  sessionUpdateSchema,
  sessionWordingSchema,
  splitBudget,
  templateWeekGoal,
  templateWording,
  pickCertification,
  pickWeekGoal,
  weekOf,
  weeksLeft,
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

test("the template ends with the goal's outcome or a demo, with steps that fill each session", () => {
  const wording = templateWording(TEMPLATE, goal, [90, 90, 45]);
  assert.deepEqual(
    wording.map((entry) => entry.title),
    [
      "Work through a Kotlin Multiplatform example",
      "Practise Kotlin Multiplatform on a small task",
      "Build a small Kotlin Multiplatform demo",
    ],
  );
  for (const [index, entry] of wording.entries()) {
    assert.equal(entry.steps.length, 4);
    assert.equal(
      entry.steps.reduce((sum, step) => sum + step.minutes, 0),
      [90, 90, 45][index],
    );
    assert.ok(entry.deliverable && entry.doneWhen);
    assert.deepEqual(
      checkPlanSession(entry).filter((problem) => problem === "steps" || problem === "deliverable"),
      [],
    );
  }
  const outcome = templateWording(TEMPLATE, { ...goal, outcome: "Ship the camera demo" }, [60]);
  assert.equal(outcome[0]!.title, "Ship the camera demo");
  assert.equal(outcome[0]!.deliverable, "Ship the camera demo");
  assert.equal(templateWording(LOCALES.de.plan.template, goal, Array(7).fill(90)).length, 7);
});

test("step minutes are fitted to the session", () => {
  const step = (minutes: number) => ({ text: "Do it", minutes });
  const splits = [
    [step(20), step(30), step(20)],
    [step(1), step(1), step(1)],
    [step(100), step(100), step(100)],
    [step(0), step(Number.NaN), step(40), step(5), step(60)],
  ];
  for (let total = 15; total <= 120; total += 5) {
    for (const split of splits) {
      const fitted = fitSteps(split, total);
      assert.equal(
        fitted.reduce((sum, entry) => sum + entry.minutes, 0),
        total,
        `${total}: ${JSON.stringify(split)}`,
      );
      assert.ok(fitted.every((entry) => entry.minutes >= 5 && entry.minutes % 5 === 0));
    }
  }
  assert.deepEqual(
    fitSteps([step(20), step(30), step(20)], 90).map((entry) => entry.minutes),
    [25, 40, 25],
  );
  assert.equal(fitSteps(Array(5).fill(step(10)), 15).length, 3, "only steps that get 5 minutes");
  assert.equal(
    fitSteps([step(10), step(10), step(10)], 47).reduce((sum, entry) => sum + entry.minutes, 0),
    47,
  );
});

const passing = {
  title: "Write an expect/actual camera contract",
  outcome: "You can show a shared camera interface with an Android implementation.",
  steps: [
    { text: "Sketch the camera interface", minutes: 20 },
    { text: "Implement the Android side with CameraX", minutes: 50 },
    { text: "Call it from shared code", minutes: 20 },
  ],
  deliverable: "A commit with the shared interface and the Android implementation",
  doneWhen: "The shared test calls the Android camera stub",
  resourceUrls: [],
};

test("the quality checks flag vague titles, long outcomes and missing parts", () => {
  assert.deepEqual(checkPlanSession(passing), []);
  assert.deepEqual(
    checkPlanSession({ ...passing, title: "Build a camera preview with CameraX" }),
    [],
  );
  for (const title of [
    "Explore Kotlin Multiplatform architecture",
    "Understand coroutines",
    "Get familiar with Compose",
    "Learn about expect/actual",
    "Erkunde die Architektur",
    "Einführung in Kotlin",
    "Überblick über FHIR",
  ]) {
    assert.deepEqual(checkPlanSession({ ...passing, title }), ["vague_title"], title);
  }
  assert.deepEqual(checkPlanSession({ ...passing, title: "" }), ["missing_title"]);
  assert.deepEqual(checkPlanSession({ ...passing, outcome: Array(26).fill("word").join(" ") }), [
    "long_outcome",
  ]);
  assert.deepEqual(checkPlanSession({ ...passing, outcome: Array(25).fill("w").join(" ") }), []);
  assert.deepEqual(checkPlanSession({ ...passing, deliverable: "" }), ["deliverable"]);
  assert.deepEqual(checkPlanSession({ ...passing, steps: passing.steps.slice(0, 2) }), ["steps"]);
  assert.deepEqual(checkPlanSession({ ...passing, deliverable: "x".repeat(161) }), ["too_long"]);
});

const VALID_RESOURCE = {
  title: "CameraX overview",
  provider: "Android Developers",
  url: "https://developer.android.com/media/camera/camerax",
  why: "Explains the library the adapter wraps.",
};

test("an empty or unreadable answer gives the template", () => {
  const template = templateWording(TEMPLATE, goal, [90, 90]);
  for (const raw of [null, "text", {}, { sessions: [] }, { sessions: [{ title: "  " }, 3] }]) {
    const plan = normalisePlanAnswer(raw, template);
    assert.equal(plan.source, "template");
    assert.deepEqual(plan.sessions, template);
    assert.deepEqual(plan.resources, []);
  }
});

test("answers are read without cutting text, steps fitted and resources mapped by title", () => {
  const template = templateWording(TEMPLATE, goal, [90, 60, 45]);
  const raw = {
    sessions: [
      {
        ...passing,
        title: "  Write an   expect/actual camera contract ",
        resources: ["camerax overview", "Unknown book"],
      },
      { ...passing, title: "x".repeat(200), resources: [] },
      { ...passing, title: "Explore the camera API", resources: [] },
      { ...passing, title: "One too many" },
    ],
    resources: [VALID_RESOURCE],
  };
  const answer = readPlanAnswer(raw, template);
  assert.equal(answer.slots.length, 3, "the session count always equals the drafts");
  assert.equal(answer.slots[0]!.wording.title, "Write an expect/actual camera contract");
  assert.deepEqual(answer.slots[0]!.wording.resourceUrls, [VALID_RESOURCE.url]);
  assert.equal(answer.slots[1]!.wording.title.length, 200, "never cut");
  assert.deepEqual(answer.slots[1]!.problems, ["too_long"]);
  assert.deepEqual(answer.slots[2]!.problems, ["vague_title"]);
  assert.deepEqual(
    answer.slots.map((slot) => slot.wording.steps.reduce((sum, step) => sum + step.minutes, 0)),
    [90, 60, 45],
  );
  assert.deepEqual(planProblems(answer), [
    { session: 2, problems: ["too_long"] },
    { session: 3, problems: ["vague_title"] },
  ]);

  const plan = normalisePlanAnswer(raw, template);
  assert.equal(plan.source, "model");
  assert.equal(plan.sessions[0]!.title, "Write an expect/actual camera contract");
  assert.deepEqual(plan.sessions[1], template[1], "a failing slot takes the template");
  assert.deepEqual(plan.sessions[2], template[2]);
  assert.ok(plan.sessions.every((session) => !session.title.endsWith("…")));
});

test("a revision replaces failing slots; passing first answers stay", () => {
  const template = templateWording(TEMPLATE, goal, [90, 90]);
  const first = readPlanAnswer(
    {
      sessions: [
        { ...passing, resources: ["CameraX overview"] },
        { ...passing, title: "Explore Compose" },
      ],
      resources: [VALID_RESOURCE],
    },
    template,
  );
  const revised = readPlanAnswer(
    {
      sessions: [
        { ...passing, title: "Understand it" },
        { ...passing, title: "Build a Compose camera screen", deliverable: "A screen" },
      ],
      resources: [],
    },
    template,
  );
  const plan = mergePlanAnswers(first, revised, template);
  assert.deepEqual(
    plan.sessions.map((session) => session.title),
    [passing.title, "Build a Compose camera screen"],
  );
  assert.deepEqual(plan.sessions[0]!.resourceUrls, [VALID_RESOURCE.url], "kept from the first");
  assert.equal(plan.resources.length, 1);

  const stillFailing = readPlanAnswer(
    { sessions: [{ ...passing }, { ...passing, deliverable: "" }] },
    template,
  );
  const mixed = mergePlanAnswers(first, stillFailing, template);
  assert.deepEqual(mixed.sessions[1], template[1], "fails twice: template for that slot");
  assert.equal(mixed.sessions[0]!.title, passing.title);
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
    { sessions: [passing], resources: [valid] },
    templateWording(TEMPLATE, goal, [90]),
  );
  assert.equal(plan.resources.length, 1);
});

test("sessions and drafts: old records parse, steps and texts are bounded", () => {
  const old = {
    id: "a".repeat(24),
    skillId: "b".repeat(24),
    title: "Practise",
    outcome: "",
    date: "2026-11-27",
    start: "10:00",
    minutes: 90,
    priority: "normal",
    done: false,
    doneAt: null,
    source: "manual",
    createdAt: "2026-11-27T10:00:00.000Z",
    updatedAt: "2026-11-27T10:00:00.000Z",
  };
  const parsed = sessionSchema.parse(old);
  assert.deepEqual(
    [parsed.steps, parsed.deliverable, parsed.doneWhen, parsed.resourceIds],
    [[], "", "", []],
  );
  assert.deepEqual([parsed.evidenceNote, parsed.evidenceLink], ["", ""]);
  const draft = {
    title: "Practise",
    outcome: "",
    date: "2026-11-27",
    start: "10:00",
    minutes: 90,
    priority: "normal",
  };
  assert.ok(planDraftSchema.safeParse(draft).success);
  assert.ok(planDraftSchema.safeParse({ ...draft, steps: passing.steps }).success);
  assert.ok(
    !planDraftSchema.safeParse({ ...draft, steps: Array(6).fill(passing.steps[0]) }).success,
  );
  assert.ok(!planDraftSchema.safeParse({ ...draft, steps: passing.steps.slice(0, 2) }).success);
  assert.ok(!planDraftSchema.safeParse({ ...draft, deliverable: "x".repeat(161) }).success);
  assert.ok(!planDraftSchema.safeParse({ ...draft, doneWhen: "x".repeat(201) }).success);
  const input = { today: "2026-11-27", now: "10:00", skillId: "a".repeat(24), minutes: 90 };
  assert.deepEqual(
    (({ aim, style, setup }) => ({ aim, style, setup }))(planPreviewInputSchema.parse(input)),
    { aim: "", style: "mixed", setup: "" },
  );
  assert.ok(!planPreviewInputSchema.safeParse({ ...input, aim: "x".repeat(201) }).success);
  assert.ok(!planPreviewInputSchema.safeParse({ ...input, style: "osmosis" }).success);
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

test("weeks left until a target date", () => {
  assert.equal(weeksLeft("", "2026-11-28"), null);
  assert.equal(weeksLeft("2026-11-20", "2026-11-28"), 0);
  assert.equal(weeksLeft("2026-11-28", "2026-11-28"), 0);
  assert.equal(weeksLeft("2026-11-29", "2026-11-28"), 1);
  assert.equal(weeksLeft("2027-02-06", "2026-11-28"), 10);
  assert.equal(weeksLeft("2027-02-07", "2026-11-28"), 11);
});

test("the week goal: the learner's aim, else a usable model goal, else the template", () => {
  const copy = LOCALES.en.plan.template;
  const fallback = templateWeekGoal(copy, { name: "Rust", outcome: "" });
  assert.match(fallback, /Rust/);
  assert.match(templateWeekGoal(copy, { name: "Rust", outcome: "Ship a CLI" }), /Ship a CLI/);
  assert.equal(pickWeekGoal("  have a  preview ", "Model goal", fallback), "have a preview");
  assert.equal(
    pickWeekGoal("", "Pass the first mock exam section", fallback),
    "Pass the first mock exam section",
  );
  assert.equal(pickWeekGoal("", "", fallback), fallback);
  assert.equal(pickWeekGoal("", "word ".repeat(26), fallback), fallback);
});

test("a certification is suggested only for an unnamed certification goal", () => {
  const unnamed = { kind: "certification", certifications: [] };
  assert.equal(
    pickCertification(unnamed, " AWS Certified  Developer – Associate "),
    "AWS Certified Developer – Associate",
  );
  assert.equal(pickCertification({ kind: "certification", certifications: ["CKA"] }, "CKAD"), "");
  assert.equal(pickCertification({ kind: "project", certifications: [] }, "CKAD"), "");
  assert.equal(pickCertification(null, "CKAD"), "");
  assert.equal(pickCertification(unnamed, "x".repeat(121)), "");
});

test("answers carry the week goal and the suggestion; a revision's win", () => {
  const durations = [90, 90];
  const template = templateWording(
    LOCALES.en.plan.template,
    { name: "Rust", outcome: "" },
    durations,
  );
  const session = (title: string) => ({
    title,
    outcome: "You can run it.",
    steps: [
      { text: "Do a", minutes: 30 },
      { text: "Do b", minutes: 30 },
      { text: "Do c", minutes: 30 },
    ],
    deliverable: "A repo",
    doneWhen: "It runs",
    resources: [],
  });
  const first = readPlanAnswer(
    {
      sessions: [session("Write a CLI"), session("Add tests")],
      weekGoal: "Ship a CLI",
      certification: "",
      resources: [],
      certificates: [],
    },
    template,
  );
  assert.equal(first.weekGoal, "Ship a CLI");
  const revised = readPlanAnswer(
    {
      sessions: [session("Write a parser"), session("Add tests")],
      weekGoal: "Parse files",
      certification: "X",
      resources: [],
      certificates: [],
    },
    template,
  );
  const merged = mergePlanAnswers(first, revised, template);
  assert.equal(merged.weekGoal, "Parse files");
  assert.equal(merged.certification, "X");
  const fallback = mergePlanAnswers(readPlanAnswer({}, template), null, template);
  assert.equal(fallback.source, "template");
  assert.equal(fallback.weekGoal, "");
});

test("a revision request carries bounded feedback and the previous wording", () => {
  const base = { today: "2026-11-28", now: "08:00", skillId: "a".repeat(24), minutes: 180 };
  assert.equal(planPreviewInputSchema.parse(base).revision, null);
  const sessions = [
    { title: "Write a CLI", outcome: "", steps: [], deliverable: "", doneWhen: "" },
  ];
  const parsed = planPreviewInputSchema.parse({
    ...base,
    revision: { feedback: " no Mac ", sessions },
  });
  assert.equal(parsed.revision?.feedback, "no Mac");
  assert.equal(parsed.revision?.weekGoal, "");
  for (const revision of [
    { feedback: "", sessions },
    { feedback: "x".repeat(501), sessions },
    { feedback: "ok", sessions: [] },
  ]) {
    assert.equal(planPreviewInputSchema.safeParse({ ...base, revision }).success, false);
  }
});

test("session evidence takes a note and an https link, or nothing", () => {
  assert.deepEqual(sessionEvidenceSchema.parse({ note: " Demo runs ", link: "" }), {
    note: "Demo runs",
    link: "",
  });
  assert.deepEqual(sessionEvidenceSchema.parse({}), { note: "", link: "" });
  assert.equal(
    sessionEvidenceSchema.parse({ link: "https://github.com/me/demo" }).link,
    "https://github.com/me/demo",
  );
  const http = sessionEvidenceSchema.safeParse({ note: "", link: "http://example.com/demo" });
  assert.ok(!http.success);
  assert.deepEqual(http.error.issues[0]?.path, ["link"]);
  assert.equal(http.error.issues[0]?.message, "invalid_url");
  assert.ok(
    !sessionEvidenceSchema.safeParse({ note: "x".repeat(PLAN_LIMITS.evidenceNote + 1) }).success,
  );
  assert.ok(
    sessionEvidenceSchema.safeParse({ note: "x".repeat(PLAN_LIMITS.evidenceNote) }).success,
  );
});

test("a hand-edited session keeps the plan's limits but not the model's checks", () => {
  const steps = (count: number, text = "Do a part of it") =>
    Array.from({ length: count }, () => ({ text, minutes: 20 }));
  const wording = {
    title: "Practise",
    outcome: "",
    steps: steps(3),
    deliverable: "",
    doneWhen: "",
  };
  const codes = (value: unknown) =>
    sessionWordingSchema.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];
  assert.deepEqual(codes(wording), [], "a short, vague title is the learner's choice");
  assert.deepEqual(codes({ ...wording, steps: [] }), [], "no steps is allowed");
  assert.deepEqual(codes({ ...wording, title: "  " }), ["required"]);
  assert.deepEqual(codes({ ...wording, steps: steps(1) }), ["too_few"]);
  assert.deepEqual(codes({ ...wording, steps: steps(2) }), ["too_few"]);
  assert.deepEqual(codes({ ...wording, steps: steps(6) }), ["too_many"]);
  assert.deepEqual(codes({ ...wording, steps: steps(3, "x".repeat(PLAN_LIMITS.stepText + 1)) }), [
    "too_long",
    "too_long",
    "too_long",
  ]);
  assert.deepEqual(codes({ ...wording, doneWhen: "x".repeat(PLAN_LIMITS.doneWhen + 1) }), [
    "too_long",
  ]);

  const update = {
    today: "2026-11-27",
    date: "2026-11-27",
    start: "20:00",
    minutes: 60,
    priority: "low",
    done: false,
  };
  const withoutWording = sessionUpdateSchema.parse(update);
  assert.equal(withoutWording.wording, undefined, "an update without wording keeps the wording");
  assert.ok(sessionUpdateSchema.safeParse({ ...update, wording }).success);
  assert.ok(
    !sessionUpdateSchema.safeParse({ ...update, wording: { ...wording, steps: steps(2) } }).success,
  );

  const edited = [30, 30, 30].map((minutes) => ({ text: "Step", minutes }));
  assert.deepEqual(
    fitSteps(edited, 60).map((step) => step.minutes),
    [20, 20, 20],
    "hand-edited minutes keep their proportions",
  );
});

test("postponed sessions keep their time, else get a free slot, or none moves", () => {
  const slot = (id: string, date: string, start: string, minutes = 60) => ({
    id,
    date,
    start,
    minutes,
  });
  const at = (slots: Map<string, { date: string; start: string }> | null) =>
    Object.fromEntries([...(slots ?? [])].map(([id, { date, start }]) => [id, `${date} ${start}`]));
  // 2026-12-10 is a Thursday; a time outside 09:00-21:00 is kept when it is free.
  assert.deepEqual(at(postponeSlots([slot("a", "2026-12-10", "22:15")], [])), {
    a: "2026-12-17 22:15",
  });
  // "a" is displaced to the first free time that day, but never onto "b", which keeps its own.
  assert.deepEqual(
    at(
      postponeSlots(
        [slot("a", "2026-12-10", "08:00"), slot("b", "2026-12-10", "09:00")],
        [slot("x", "2026-12-17", "08:30", 30)],
      ),
    ),
    { a: "2026-12-17 10:00", b: "2026-12-17 09:00" },
  );
  // The weekday is taken: the first free time of the week.
  const day = (date: string) => slot(date, date, "00:00", 24 * 60);
  assert.deepEqual(at(postponeSlots([slot("a", "2026-12-10", "18:00")], [day("2026-12-17")])), {
    a: "2026-12-14 09:00",
  });
  const full = [14, 15, 16, 17, 18, 19, 20].map((date) => day(`2026-12-${date}`));
  assert.equal(postponeSlots([slot("a", "2026-12-10", "18:00")], full), null);
});

test("a free focus neither blocks the plan nor is blocked, and is no planned time", () => {
  const slot = { date: "2026-11-23", start: "18:00", minutes: 60 };
  const planned = { ...slot, id: "a", source: "manual" };
  const focus = { ...slot, id: "b", source: "focus" };
  assert.equal(overlaps(slot, [focus]), null);
  assert.equal(overlaps(focus, [planned]), null);
  assert.equal(overlaps(slot, [focus, planned])?.id, "a");
  assert.equal(scheduledMinutes([planned, focus]), 60);
});

test("a free focus stays within the day it is finished on", () => {
  assert.equal(freeFocusStart("18:20", 25), "17:55");
  assert.equal(freeFocusStart("00:10", 25), "00:00");
  const input = {
    today: "2026-11-23",
    skillId: "65a1b2c3d4e5f60718293a4b",
    title: "Free focus",
    start: "17:55",
    minutes: 25,
  };
  assert.deepEqual(freeFocusSchema.parse(input).materialIds, []);
  assert.equal(freeFocusSchema.safeParse({ ...input, minutes: 4 }).success, false);
  assert.equal(freeFocusSchema.safeParse({ ...input, minutes: 481 }).success, false);
  assert.equal(freeFocusSchema.safeParse({ ...input, title: " " }).success, false);
  assert.equal(freeFocusSchema.safeParse({ ...input, start: "23:50" }).success, false);
});
