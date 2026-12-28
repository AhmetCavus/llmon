import assert from "node:assert/strict";
import { test } from "node:test";
import {
  briefFingerprint,
  briefInputSchema,
  makeRequirement,
  requirementId,
  stableHash,
  type Brief,
  type Requirement,
} from "../src/briefs.ts";
import { experienceInputSchema, uniqueNames } from "../src/experience.ts";
import {
  combineResults,
  exactMatches,
  profileLabels,
  requirementsToJudge,
  reviewState,
  validateJudgement,
  withoutMissingCites,
} from "../src/matching.ts";
import {
  cleanAliases,
  findSkill,
  skillKey,
  skillStatusCounts,
  filterSkills,
  fallbackSkillColor,
  nextMilestones,
  nextSkillColor,
  SKILL_COLORS,
  skillSourceSchema,
  skillStrategySchema,
  storedStrategy,
  skillInputSchema,
  skillSchema,
  type Skill,
} from "../src/skills.ts";

const id = (n: number) => n.toString(16).padStart(24, "0");

test("skill keys ignore case, accents and spacing", () => {
  assert.equal(skillKey("Kotlin Multiplatform"), skillKey("kotlin multiplatform"));
  assert.equal(skillKey("  Kotlin   Multiplatform "), skillKey("KotlinMultiplatform"));
  assert.equal(skillKey("Résumé writing"), skillKey("resume WRITING"));
  assert.equal(skillKey("Node.js"), skillKey("node js"));
  assert.equal(skillKey("jetpack-compose"), skillKey("Jetpack Compose"));
  assert.notEqual(skillKey("C#"), skillKey("C"));
  assert.notEqual(skillKey("C++"), skillKey("C"));
  assert.deepEqual(uniqueNames(["Kotlin", "kotlin ", "KOTLIN", "Swift"]), ["Kotlin", "Swift"]);
  assert.deepEqual(cleanAliases("Kotlin Multiplatform", ["KMP", "kmp", "kotlin multiplatform"]), [
    "KMP",
  ]);
});

const skill = (n: number, over: Partial<Skill> = {}): Skill => ({
  id: id(n),
  name: `Skill ${n}`,
  key: skillKey(`Skill ${n}`),
  aliases: [],
  level: "unassessed",
  target: "independent",
  status: "needs_review",
  outcome: "",
  evidenceNote: "",
  experienceIds: [],
  sources: [],
  strategy: null,
  color: "lime",
  milestones: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...over,
});

test("skills are found by name or alias, and counted per filter", () => {
  const skills = [
    skill(1, { name: "Kotlin Multiplatform", aliases: ["KMP"], status: "established" }),
    skill(2, { name: "Android accessibility", status: "learning" }),
    skill(3, { name: "CameraX" }),
  ];
  assert.equal(findSkill(skills, "kmp")?.id, id(1));
  assert.equal(findSkill(skills, "kotlin  multiplatform")?.id, id(1));
  assert.equal(findSkill(skills, "Swift"), undefined);
  assert.deepEqual(skillStatusCounts(skills), {
    all: 3,
    needs_review: 1,
    learning: 1,
    established: 1,
    deferred: 0,
  });
  assert.deepEqual(
    filterSkills(skills, "needs_review").map((entry) => entry.name),
    ["CameraX"],
  );
});

test("requirement ids are stable and fingerprints follow the text", () => {
  assert.match(stableHash("x"), /^[a-f0-9]{16}$/);
  assert.equal(stableHash(""), "cbf29ce484222325");
  assert.equal(
    requirementId("technical", "Kotlin Multiplatform"),
    requirementId("technical", "kotlin multiplatform"),
  );
  assert.notEqual(requirementId("technical", "Kotlin"), requirementId("language", "Kotlin"));
  const a = makeRequirement(
    {
      text: "Must have KMP",
      skill: "Kotlin Multiplatform",
      mandatory: true,
      category: "technical",
    },
    false,
  );
  const b = makeRequirement(
    {
      text: "Kotlin Multiplatform experience",
      skill: "kotlin multiplatform",
      mandatory: false,
      category: "technical",
    },
    true,
  );
  // Wording and flags change, the id stays: decisions stay attached.
  assert.equal(a.id, b.id);
  assert.equal(
    briefFingerprint("Camera", "Must have  KMP.\n"),
    briefFingerprint("camera", "must have KMP."),
  );
  assert.notEqual(
    briefFingerprint("Camera", "Must have KMP."),
    briefFingerprint("Camera", "Must have Swift."),
  );
});

test("briefs keep a link only as text and need a description", () => {
  const brief = briefInputSchema.parse({
    title: "Mobile camera engineer",
    url: "example.com/job",
    description: "Must have Kotlin Multiplatform and Android accessibility experience.",
  });
  assert.equal(brief.url, "https://example.com/job");
  assert.ok(
    !briefInputSchema.safeParse({
      title: "x",
      url: "javascript:alert(1)",
      description: "x".repeat(30),
    }).success,
  );
  assert.ok(!briefInputSchema.safeParse({ title: "x", description: "short" }).success);
});

test("experience needs an organisation or role and a sensible period", () => {
  assert.ok(!experienceInputSchema.safeParse({}).success);
  assert.ok(
    !experienceInputSchema.safeParse({ role: "Dev", start: "2024-01", end: "2023-01" }).success,
  );
  const ongoing = experienceInputSchema.parse({ role: "Dev", end: "2024-01", ongoing: true });
  assert.equal(ongoing.end, null);
});

// ---------------------------------------------------------------------------------------
// Matching rules (D4)

const requirement = (skillName: string, category: Requirement["category"] = "technical") =>
  makeRequirement({ text: skillName, skill: skillName, mandatory: true, category }, false);

const kmp = requirement("KMP camera integration");
const a11y = requirement("Android accessibility");
const german = requirement("German", "language");
const requirements = [kmp, a11y, german];
const experience = [{ id: id(10) }, { id: id(11) }];
const skills = [
  skill(20, { name: "Android accessibility", status: "established", experienceIds: [id(11)] }),
];
const labels = profileLabels(experience, skills);

test("labels are mapped to entries and unknown labels are dropped", () => {
  assert.deepEqual(labels.get("E01"), { kind: "experience", id: id(10) });
  assert.deepEqual(labels.get("S01"), { kind: "skill", id: id(20) });
  const results = validateJudgement(
    {
      results: [
        {
          requirement: 1,
          state: "transferable",
          cites: ["E01", "E99", "e01"],
          note: "Native camera work.",
        },
      ],
    },
    [kmp],
    labels,
  );
  assert.deepEqual(results.get(kmp.id), {
    state: "transferable",
    cites: [{ kind: "experience", id: id(10) }],
    note: "Native camera work.",
    rule: "model",
  });
});

test("uncited claims and gaps become unknown, missing numbers stay unknown", () => {
  const results = validateJudgement(
    {
      results: [
        { requirement: 1, state: "direct", cites: ["E42"], note: "Invented." },
        { requirement: 2, state: "gap", cites: [], note: "Nothing found." },
        { requirement: 7, state: "direct", cites: ["E01"], note: "No such requirement." },
        { requirement: 1, state: "direct", cites: ["E01"], note: "Repeated." },
      ],
    },
    requirements,
    labels,
  );
  assert.deepEqual([results.get(kmp.id)?.rule, results.get(kmp.id)?.state], ["uncited", "unknown"]);
  assert.deepEqual(
    [results.get(a11y.id)?.rule, results.get(a11y.id)?.state],
    ["undocumented", "unknown"],
  );
  assert.deepEqual(
    [results.get(german.id)?.rule, results.get(german.id)?.state],
    ["unanswered", "unknown"],
  );
  // A gap that cites related experience is kept.
  const gap = validateJudgement(
    { results: [{ requirement: 1, state: "gap", cites: ["E01"], note: "Only Android." }] },
    [kmp],
    labels,
  );
  assert.equal(gap.get(kmp.id)?.state, "gap");
  // An unreadable answer leaves everything unknown.
  assert.equal(validateJudgement("nonsense", requirements, labels).get(kmp.id)?.rule, "unanswered");
});

test("exact matches win and decided requirements are not judged again", () => {
  const exact = exactMatches(requirements, skills);
  assert.deepEqual(exact.get(a11y.id), {
    state: "direct",
    cites: [
      { kind: "skill", id: id(20) },
      { kind: "experience", id: id(11) },
    ],
    note: "",
    rule: "exact",
  });
  // Only an Established skill counts.
  assert.equal(exactMatches(requirements, [{ ...skills[0]!, status: "learning" }]).size, 0);
  const decisions = {
    [german.id]: { kind: "skip" as const, skillId: null, at: "2026-01-01T00:00:00.000Z" },
  };
  assert.deepEqual(
    requirementsToJudge(requirements, decisions, exact).map((entry) => entry.id),
    [kmp.id],
  );
  const judged = validateJudgement(
    { results: [{ requirement: 1, state: "partial", cites: ["E01"], note: "" }] },
    [kmp],
    labels,
  );
  const previous = {
    [german.id]: { state: "unknown" as const, cites: [], note: "", rule: "model" as const },
    // The model never overrides an exact match, even from an earlier run.
    [a11y.id]: {
      state: "gap" as const,
      cites: [{ kind: "experience" as const, id: id(10) }],
      note: "",
      rule: "model" as const,
    },
  };
  const combined = combineResults(requirements, exact, judged, previous);
  assert.equal(combined[a11y.id]?.rule, "exact");
  assert.equal(combined[kmp.id]?.state, "partial");
  assert.equal(combined[german.id]?.state, "unknown");
});

test("citations of deleted entries are removed", () => {
  const result = {
    state: "direct" as const,
    cites: [{ kind: "experience" as const, id: id(10) }],
    note: "x",
    rule: "model" as const,
  };
  assert.equal(withoutMissingCites(result, new Set([id(10)])), result);
  assert.deepEqual(withoutMissingCites(result, new Set()), {
    state: "unknown",
    cites: [],
    note: "",
    rule: "uncited",
  });
});

test("the review counts decisions and notices outdated results", () => {
  const brief: Pick<Brief, "extraction" | "matching" | "decisions"> = {
    extraction: { fingerprint: "f", at: "2026-01-01T10:00:00.000Z", requirements },
    matching: {
      at: "2026-01-01T11:00:00.000Z",
      profileChangedAt: "2026-01-01T09:00:00.000Z",
      results: { [kmp.id]: { state: "partial", cites: [], note: "", rule: "model" } },
    },
    decisions: {
      [kmp.id]: { kind: "learn", skillId: id(30), at: "2026-01-01T12:00:00.000Z" },
      [a11y.id]: { kind: "confirm", skillId: id(20), at: "2026-01-01T12:00:00.000Z" },
    },
  };
  const state = reviewState(brief, "2026-01-01T09:00:00.000Z");
  assert.deepEqual([state.decided, state.total, state.nextOpen], [2, 3, german.id]);
  assert.equal(state.outdated, false);
  assert.equal(state.matched, true);
  // New experience after matching.
  assert.equal(reviewState(brief, "2026-01-02T00:00:00.000Z").outdated, true);
  // Requirements edited after matching.
  assert.equal(
    reviewState(
      { ...brief, extraction: { ...brief.extraction!, at: "2026-01-01T13:00:00.000Z" } },
      null,
    ).outdated,
    true,
  );
  // Never matched: nothing is outdated yet.
  assert.equal(
    reviewState({ ...brief, matching: null }, "2026-01-02T00:00:00.000Z").outdated,
    false,
  );
});

test("a strategic goal is optional, bounded and survives old records", () => {
  const stored = {
    id: id(1),
    name: "HL7 FHIR R4",
    key: "hl7fhirr4",
    aliases: [],
    level: "new",
    target: "practising",
    status: "learning",
    outcome: "",
    evidenceNote: "",
    experienceIds: [],
    sources: [],
    createdAt: "2026-11-01T10:00:00.000Z",
    updatedAt: "2026-11-01T10:00:00.000Z",
  };
  assert.equal(skillSchema.parse(stored).strategy, null);

  const input = skillInputSchema.parse({
    name: "HL7 FHIR R4",
    strategy: { kind: "certification", targetDate: "2027-03-31" },
  });
  assert.deepEqual(input.strategy, {
    kind: "certification",
    certifications: [],
    description: "",
    targetDate: "2027-03-31",
  });
  assert.equal(skillInputSchema.parse({ name: "Rust" }).strategy, undefined);
  assert.equal(skillInputSchema.parse({ name: "Rust", strategy: null }).strategy, null);
  assert.equal(
    skillInputSchema.safeParse({
      name: "Rust",
      strategy: { kind: "certification", targetDate: "31.03.2027" },
    }).success,
    false,
  );
  assert.equal(
    skillInputSchema.safeParse({
      name: "Rust",
      strategy: { kind: "project", description: "x".repeat(301) },
    }).success,
    false,
  );
  assert.equal(
    skillInputSchema.safeParse({ name: "Rust", strategy: { kind: "exam" } }).success,
    false,
  );
});

test("goal colours: ten of them, the least-used first and a stable fallback", () => {
  assert.equal(SKILL_COLORS.length, 10);
  assert.equal(nextSkillColor([]), "lime");
  assert.equal(nextSkillColor(["lime"]), "sea");
  assert.equal(nextSkillColor(["sea", "lime", "lime"]), "violet");
  assert.equal(nextSkillColor([...SKILL_COLORS]), "lime", "all used once: start again");
  assert.equal(fallbackSkillColor(id(7)), fallbackSkillColor(id(7)));
  assert.ok(SKILL_COLORS.includes(fallbackSkillColor(id(8))));
  assert.equal(skillInputSchema.safeParse({ name: "Rust", color: "purple" }).success, false);
  assert.equal(skillInputSchema.parse({ name: "Rust" }).color, undefined);
});

test("milestones: default to none, at most eight, and a role source parses", () => {
  const stored = skillSchema.parse({ ...skill(1), milestones: undefined });
  assert.deepEqual(stored.milestones, []);
  const nine = Array.from({ length: 9 }, (_, n) => ({ text: `Step ${n}` }));
  assert.equal(skillInputSchema.safeParse({ name: "Rust", milestones: nine }).success, false);
  assert.equal(
    skillInputSchema.safeParse({ name: "Rust", milestones: nine.slice(0, 8) }).success,
    true,
  );
  assert.equal(
    skillInputSchema.safeParse({ name: "Rust", milestones: [{ text: "x".repeat(121) }] }).success,
    false,
  );
  assert.equal(skillInputSchema.parse({ name: "Rust" }).milestones, undefined, "omitted keeps");
  assert.deepEqual(skillSourceSchema.parse({ kind: "role", roleId: id(4) }), {
    kind: "role",
    roleId: id(4),
  });
});

test("milestones keep their identity and done date through edits and reordering", () => {
  let n = 0;
  const newId = () => (++n).toString(16).padStart(16, "0");
  const first = nextMilestones(
    [],
    [
      { text: "Run a local cluster", done: true },
      { text: "Deploy with Helm", done: false },
    ],
    "2026-12-01",
    newId,
  );
  assert.deepEqual(
    first.map((m) => [m.text, m.done, m.doneAt]),
    [
      ["Run a local cluster", true, "2026-12-01"],
      ["Deploy with Helm", false, null],
    ],
  );
  const [cluster, helm] = first;
  // Reorder, reword the done one, tick the open one on a later day.
  const second = nextMilestones(
    first,
    [
      { id: helm!.id, text: "Deploy a service with Helm", done: true },
      { id: cluster!.id, text: "Run a local cluster (kind)", done: true },
    ],
    "2026-12-11",
    newId,
  );
  assert.deepEqual(
    second.map((m) => [m.id, m.doneAt]),
    [
      [helm!.id, "2026-12-11"],
      [cluster!.id, "2026-12-01"],
    ],
  );
  // Unticking clears the date; an unknown id becomes a new milestone.
  const third = nextMilestones(
    second,
    [
      { id: cluster!.id, text: "Run a local cluster (kind)", done: false },
      { id: "ffffffffffffffff", text: "Write a chart", done: false },
    ],
    "2026-12-12",
    newId,
  );
  assert.equal(third[0]!.doneAt, null);
  assert.notEqual(third[1]!.id, "ffffffffffffffff");
});

test("a certification goal keeps up to five certifications in order, each once", () => {
  const goal = (names: string[]) =>
    skillStrategySchema.safeParse({
      kind: "certification",
      certifications: names.map((name) => ({ name })),
    });
  assert.deepEqual(goal([" CKA ", "", "CKS", "cka", "AWS  Developer"]).data?.certifications, [
    { name: "CKA", url: "" },
    { name: "CKS", url: "" },
    { name: "AWS Developer", url: "" },
  ]);
  const exams = ["A", "B", "C", "D", "E"];
  assert.equal(goal([...exams, "a", ""]).success, true, "repeats and blanks do not count");
  assert.equal(goal([...exams, "F"]).success, false);
  assert.equal(goal(["x".repeat(121)]).success, false);
});

test("a certification may have an https link, which needs a name", () => {
  const goal = (...certifications: { name: string; url?: string }[]) =>
    skillStrategySchema.safeParse({ kind: "certification", certifications });
  const url = "https://www.cncf.io/training/certification/cka/";
  assert.deepEqual(goal({ name: "CKA", url: ` ${url} ` }).data?.certifications, [
    { name: "CKA", url },
  ]);
  assert.deepEqual(
    goal({ name: "CKA" }, { name: "cka", url }).data?.certifications,
    [{ name: "CKA", url }],
    "a repetition gives its link to the first entry",
  );
  assert.deepEqual(
    goal({ name: "CKA", url }, { name: "cka", url: "https://example.com/" }).data?.certifications,
    [{ name: "CKA", url }],
  );
  for (const bad of ["http://example.com", "example.com", "javascript:alert(1)", "https://a@b.c"]) {
    assert.equal(goal({ name: "CKA", url: bad }).success, false, bad);
  }
  assert.equal(goal({ name: " ", url }).success, false, "a link without a name is refused");
});

test("certifications stored in an older shape read as entries without a link", () => {
  const read = (value: unknown) => skillStrategySchema.nullable().parse(storedStrategy(value));
  const older = { kind: "certification", description: "", targetDate: "" };
  assert.deepEqual(read({ ...older, certification: "CKA" }), {
    ...older,
    certifications: [{ name: "CKA", url: "" }],
  });
  assert.deepEqual(read({ ...older, certification: "" })?.certifications, []);
  assert.deepEqual(read({ ...older, certifications: ["CKA", "CKS"] })?.certifications, [
    { name: "CKA", url: "" },
    { name: "CKS", url: "" },
  ]);
  const current = { ...older, certifications: [{ name: "CKA", url: "https://example.com/" }] };
  assert.deepEqual(read(current), current);
  assert.equal(read(null), null);
});
