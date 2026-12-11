import assert from "node:assert/strict";
import { test } from "node:test";
import { requirementId, SKILL_LEVELS, skillKey, type Skill } from "../src/index.ts";
import {
  defaultTarget,
  groupRoles,
  knowledgeRequirement,
  linkRequirements,
  mergeRoleSources,
  ROLE_LIMITS,
  ROLE_TARGETS,
  roleCoverage,
  roleDraftRequestSchema,
  roleRequirementInputSchema,
  roleSaveSchema,
  withSuggestedLinks,
  type DraftSource,
  type RoleRequirement,
} from "../src/roles.ts";

const id = (n: number) => n.toString(16).padStart(24, "0");

const skill = (n: number, over: Partial<Skill> = {}): Skill => ({
  id: id(n),
  name: `Skill ${n}`,
  key: skillKey(`Skill ${n}`),
  aliases: [],
  level: "unassessed",
  target: "independent",
  status: "learning",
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

const requirement = (skillName: string, over: Partial<RoleRequirement> = {}): RoleRequirement => ({
  id: requirementId("technical", skillName),
  skill: skillName,
  text: skillName,
  category: "technical",
  mandatory: true,
  target: "independent",
  origin: "manual",
  sources: 0,
  skillId: null,
  ...over,
});

test("targets are every skill level except unassessed", () => {
  assert.deepEqual([...ROLE_TARGETS], SKILL_LEVELS.slice(1));
  assert.equal(defaultTarget(true), "independent");
  assert.equal(defaultTarget(false), "practising");
});

test("draft requests: a name is needed, at most five texts of 12,000 characters", () => {
  assert.equal(roleDraftRequestSchema.safeParse({ name: "  " }).success, false);
  assert.equal(roleDraftRequestSchema.safeParse({}).success, false);
  const ad = "We are looking for a data engineer with Kafka and Spark.";
  assert.equal(
    roleDraftRequestSchema.safeParse({ name: "Data Engineer", texts: Array(6).fill(ad) }).success,
    false,
  );
  assert.equal(
    roleDraftRequestSchema.safeParse({ name: "Data Engineer", texts: Array(5).fill(ad) }).success,
    true,
  );
  assert.equal(
    roleDraftRequestSchema.safeParse({
      name: "Data Engineer",
      texts: ["x".repeat(ROLE_LIMITS.text + 1)],
    }).success,
    false,
  );
  const parsed = roleDraftRequestSchema.parse({
    name: "Data Engineer",
    briefIds: [id(1), id(1)],
  });
  assert.deepEqual(parsed.briefIds, [id(1)]);
  assert.deepEqual(parsed.texts, []);
});

test("save input: relation defaults to current and a link needs a skill", () => {
  const saved = roleSaveSchema.parse({ name: "Backend Developer" });
  assert.equal(saved.relation, "current");
  assert.equal(roleSaveSchema.safeParse({ name: "X", relation: "dream" }).success, false);
  assert.equal(
    roleRequirementInputSchema.safeParse({ skill: "Go", choice: "link" }).success,
    false,
  );
  assert.equal(
    roleRequirementInputSchema.safeParse({ skill: "Go", choice: "link", skillId: id(1) }).success,
    true,
  );
  assert.equal(
    roleRequirementInputSchema.safeParse({ skill: "Go", target: "unassessed" }).success,
    false,
  );
});

test("coverage: met must-haves and nice-to-haves, from the learner's skills", () => {
  const skills = [
    skill(1, { level: "independent" }),
    skill(2, { level: "advanced" }),
    skill(3, { level: "practising" }),
    skill(4, { level: "practising" }),
  ];
  const role = {
    relation: "current" as const,
    requirements: [
      requirement("A", { skillId: id(1) }),
      requirement("B", { skillId: id(2) }),
      requirement("C", { skillId: id(3) }),
      requirement("D"),
      requirement("E", { mandatory: false, target: "practising", skillId: id(4) }),
    ],
  };
  assert.deepEqual(roleCoverage(role, skills), {
    mustMet: 2,
    must: 4,
    niceMet: 1,
    nice: 1,
    ready: false,
  });
});

test("coverage: Ready only for a target role with every must-have met", () => {
  const skills = [skill(1, { level: "independent" })];
  const requirements = [requirement("A", { skillId: id(1) })];
  assert.equal(roleCoverage({ relation: "target", requirements }, skills).ready, true);
  assert.equal(roleCoverage({ relation: "current", requirements }, skills).ready, false);
  assert.equal(roleCoverage({ relation: "target", requirements: [] }, skills).ready, false);
});

test("coverage: a deferred or deleted skill counts as open", () => {
  const requirements = [requirement("A", { skillId: id(1) }), requirement("B", { skillId: id(9) })];
  const coverage = roleCoverage({ relation: "target", requirements }, [
    skill(1, { level: "advanced", status: "deferred" }),
  ]);
  assert.equal(coverage.mustMet, 0);
  assert.equal(coverage.must, 2);
});

test("grouping keeps the relation order, sorts by name and leaves out empty groups", () => {
  const roles = [
    { name: "SRE", relation: "target" as const },
    { name: "Backend Developer", relation: "current" as const },
    { name: "platform engineer", relation: "target" as const },
  ];
  assert.deepEqual(
    groupRoles(roles).map((group) => [group.relation, group.roles.map((role) => role.name)]),
    [
      ["current", ["Backend Developer"]],
      ["target", ["platform engineer", "SRE"]],
    ],
  );
  assert.deepEqual(
    groupRoles([roles[1]!]).map((group) => group.relation),
    ["current"],
  );
});

const extracted = (skillName: string, mandatory: boolean) => ({
  id: requirementId("technical", skillName),
  skill: skillName,
  text: skillName,
  category: "technical" as const,
  mandatory,
});

test("merging sources: must-have by half the sources, ordered by how many name it", () => {
  const sources: DraftSource[] = [
    { origin: "text", requirements: [extracted("Kafka", true), extracted("Spark", false)] },
    { origin: "text", requirements: [extracted("kafka", true), extracted("Airflow", true)] },
    { origin: "brief", requirements: [extracted("Kafka", false), extracted("Spark", false)] },
  ];
  const draft = mergeRoleSources(sources);
  assert.deepEqual(
    draft.map((entry) => [entry.skill, entry.mandatory, entry.sources, entry.target]),
    [
      ["Kafka", true, 3, "independent"],
      ["Spark", false, 2, "practising"],
      ["Airflow", false, 1, "practising"],
    ],
  );
  assert.equal(draft[0]!.origin, "text");
  assert.ok(draft.every((entry) => entry.skillId === null && !entry.suggested));
});

test("merging sources: one source keeps its own flags; at most fifteen requirements", () => {
  const many = Array.from({ length: 20 }, (_, n) => extracted(`Tool ${n}`, n % 2 === 0));
  const draft = mergeRoleSources([{ origin: "text", requirements: many }]);
  assert.equal(draft.length, ROLE_LIMITS.draft);
  assert.equal(draft[0]!.mandatory, true, "must-haves first among equal counts");
  assert.ok(draft.slice(0, 10).every((entry) => entry.mandatory));
});

test("knowledge requirements keep a valid target and fall back otherwise", () => {
  const base = { skill: "Terraform", text: "IaC", category: "technical" as const };
  assert.equal(
    knowledgeRequirement({ ...base, mandatory: true, target: "advanced" }).target,
    "advanced",
  );
  assert.equal(
    knowledgeRequirement({ ...base, mandatory: false, target: "guru" }).target,
    "practising",
  );
  assert.equal(
    knowledgeRequirement({ ...base, mandatory: true, target: "unassessed" }).target,
    "independent",
  );
  assert.equal(
    knowledgeRequirement({ ...base, mandatory: true, target: "new" }).origin,
    "knowledge",
  );
});

test("linking: exact name or alias, one requirement per skill", () => {
  const skills = [
    skill(1, { name: "Kubernetes", aliases: ["K8s"] }),
    skill(2, { name: "Terraform" }),
  ];
  const draft = [
    knowledgeRequirement({
      skill: "K8s",
      text: "",
      category: "technical",
      mandatory: true,
      target: "",
    }),
    knowledgeRequirement({
      skill: "kubernetes",
      text: "",
      category: "technical",
      mandatory: false,
      target: "",
    }),
    knowledgeRequirement({
      skill: "Cloud",
      text: "",
      category: "technical",
      mandatory: true,
      target: "",
    }),
  ];
  const linked = linkRequirements(draft, skills);
  assert.deepEqual(
    linked.map((entry) => entry.skillId),
    [id(1), null, null],
  );
});

test("suggested links only to the learner's own, unused skills", () => {
  const draft = [
    knowledgeRequirement({
      skill: "Postgres",
      text: "",
      category: "technical",
      mandatory: true,
      target: "",
    }),
    knowledgeRequirement({
      skill: "Cloud",
      text: "",
      category: "technical",
      mandatory: true,
      target: "",
    }),
    {
      ...knowledgeRequirement({
        skill: "Go",
        text: "",
        category: "technical",
        mandatory: true,
        target: "",
      }),
      skillId: id(3),
    },
  ];
  const proposals = new Map([
    [draft[0]!.id, id(1)],
    [draft[1]!.id, id(9)],
    [draft[2]!.id, id(1)],
  ]);
  const result = withSuggestedLinks(draft, proposals, new Set([id(1), id(3)]));
  assert.deepEqual(
    result.map((entry) => [entry.skillId, entry.suggested]),
    [
      [id(1), true],
      [null, false],
      [id(3), false],
    ],
  );
});
