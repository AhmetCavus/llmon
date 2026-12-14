import assert from "node:assert/strict";
import { test } from "node:test";
import {
  filterKnowledge,
  groupKnowledge,
  KNOWLEDGE_KINDS,
  KNOWLEDGE_LIMITS,
  knowledgeFiltersOf,
  knowledgeFromSkillSchema,
  knowledgeKey,
  knowledgeLinksSchema,
  knowledgeQuery,
  knowledgeSaveSchema,
  normaliseKnowledge,
  roleCoverage,
  roleKnowledge,
  SKILL_LIMITS,
  skillInputSchema,
  stateFromSkill,
  type KnowledgeItem,
} from "../src/index.ts";

const id = (n: number) => n.toString(16).padStart(24, "0");
const ANDROID = id(1);
const BACKEND = id(2);
const ROLE = id(9);

const item = (n: number, name: string, over: Partial<KnowledgeItem> = {}): KnowledgeItem => ({
  id: id(100 + n),
  name,
  key: knowledgeKey(name),
  kind: "technology",
  state: "to_learn",
  note: "",
  skillIds: [],
  roleIds: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...over,
});

const requirement = (skillId: string | null) => ({
  id: "a".repeat(16),
  skill: "Android Development",
  text: "",
  category: "technical" as const,
  mandatory: true,
  target: "independent" as const,
  origin: "manual" as const,
  sources: 0,
  skillId,
});
const role = { id: ROLE, relation: "target" as const, requirements: [requirement(ANDROID)] };

test("an item needs a name and a type; everything else has a default", () => {
  assert.deepEqual(
    knowledgeSaveSchema.parse({ name: "  Ports  &  Adapters ", kind: "architecture" }),
    {
      name: "Ports & Adapters",
      kind: "architecture",
      state: "to_learn",
      note: "",
      skillIds: [],
      roleIds: [],
    },
  );
  assert.equal(knowledgeSaveSchema.safeParse({ name: "MVVM" }).success, false);
  assert.equal(knowledgeSaveSchema.safeParse({ name: " ", kind: "pattern" }).success, false);
  assert.equal(knowledgeSaveSchema.safeParse({ name: "MVVM", kind: "wisdom" }).success, false);
  const tooLong = "x".repeat(KNOWLEDGE_LIMITS.name + 1);
  assert.equal(knowledgeSaveSchema.safeParse({ name: tooLong, kind: "pattern" }).success, false);
});

test("a note holds exactly what a skill's outcome holds", () => {
  const text = "x".repeat(SKILL_LIMITS.outcome);
  assert.equal(
    knowledgeSaveSchema.safeParse({ name: "A", kind: "pattern", note: text }).success,
    true,
  );
  assert.equal(skillInputSchema.safeParse({ name: "A", outcome: text }).success, true);
  assert.equal(
    knowledgeSaveSchema.safeParse({ name: "A", kind: "pattern", note: `${text}x` }).success,
    false,
  );
});

test("links are set for one skill or one role, never both or none", () => {
  assert.equal(knowledgeLinksSchema.safeParse({ skillId: ANDROID }).success, true);
  assert.equal(knowledgeLinksSchema.safeParse({ roleId: ROLE }).success, true);
  assert.equal(knowledgeLinksSchema.safeParse({}).success, false);
  assert.equal(knowledgeLinksSchema.safeParse({ skillId: ANDROID, roleId: ROLE }).success, false);
});

test("a skill cannot become knowledge of itself", () => {
  const move = { skillId: ANDROID, kind: "technology", skillIds: [ANDROID] };
  assert.equal(knowledgeFromSkillSchema.safeParse(move).success, false);
  assert.equal(knowledgeFromSkillSchema.safeParse({ ...move, skillIds: [BACKEND] }).success, true);
});

test("the state of a moved skill follows its status", () => {
  assert.equal(stateFromSkill("established"), "applied");
  assert.equal(stateFromSkill("learning"), "learning");
  assert.equal(stateFromSkill("needs_review"), "to_learn");
  assert.equal(stateFromSkill("deferred"), "to_learn");
});

test("a role has its own items and those of its linked skills, once each", () => {
  const guide = item(1, "Kotlin Coding Guidelines", { skillIds: [ANDROID], roleIds: [ROLE] });
  const mvvm = item(2, "MVVM", { skillIds: [ANDROID, BACKEND] });
  const other = item(3, "Kafka", { skillIds: [BACKEND] });
  assert.deepEqual(roleKnowledge(role, [other, mvvm, guide]), [
    { item: guide, direct: true, skillIds: [ANDROID] },
    { item: mvvm, direct: false, skillIds: [ANDROID] },
  ]);
});

test("knowledge has no say in a role's coverage", () => {
  const skills = [{ id: ANDROID, level: "independent" as const, status: "learning" as const }];
  const open = item(1, "MVVM", { skillIds: [ANDROID], roleIds: [ROLE] });
  assert.equal(roleKnowledge(role, [open]).length, 1);
  assert.equal(roleCoverage(role, skills).ready, true);
});

test("filters combine; a role includes its linked skills' items", () => {
  const mvvm = item(1, "MVVM", { kind: "architecture", skillIds: [ANDROID] });
  const koin = item(2, "Koin", { skillIds: [ANDROID], state: "applied" });
  const kafka = item(3, "Kafka", { skillIds: [BACKEND] });
  const all = [mvvm, koin, kafka];
  assert.deepEqual(filterKnowledge(all, {}, [role]), all);
  assert.deepEqual(filterKnowledge(all, { roleId: ROLE }, [role]), [mvvm, koin]);
  assert.deepEqual(filterKnowledge(all, { skillId: ANDROID, state: "to_learn" }, [role]), [mvvm]);
  assert.deepEqual(filterKnowledge(all, { kind: "technology", roleId: ROLE }, [role]), [koin]);
  assert.deepEqual(filterKnowledge(all, { roleId: id(77) }, [role]), []);
});

test("items are grouped by type in a fixed order, by name, without empty groups", () => {
  const groups = groupKnowledge([
    item(1, "YAGNI", { kind: "practice" }),
    item(2, "koin"),
    item(3, "Hilt"),
  ]);
  assert.deepEqual(
    groups.map((group) => [group.kind, group.items.map((entry) => entry.name)]),
    [
      ["technology", ["Hilt", "koin"]],
      ["practice", ["YAGNI"]],
    ],
  );
  assert.equal(KNOWLEDGE_KINDS.length, 5);
});

test("filters survive the address, unknown values are ignored", () => {
  const filters = { kind: "pattern", state: "applied", skillId: ANDROID, roleId: ROLE } as const;
  assert.deepEqual(knowledgeFiltersOf(new URLSearchParams(knowledgeQuery(filters))), filters);
  const odd = knowledgeFiltersOf(new URLSearchParams("type=x&state=y&skill=z"));
  assert.deepEqual(knowledgeQuery(odd), {});
});

test("suggestions: only usable, new to the skill, and never one of the learner's skills", () => {
  const yagni = item(1, "YAGNI", { kind: "practice" });
  const result = normaliseKnowledge(
    {
      items: [
        { name: "MVVM", kind: "architecture" },
        { name: "mvvm", kind: "pattern" },
        { name: "yagni", kind: "guideline" },
        { name: "Koin", kind: "technology" },
        { name: "Wisdom", kind: "wisdom" },
        { name: "", kind: "pattern" },
        { name: "x".repeat(61), kind: "pattern" },
        { name: "KMP", kind: "technology" },
        { name: "Android", kind: "technology" },
        "text",
      ],
    },
    {
      skill: { name: "Android Development", aliases: ["Android"] },
      linked: ["koin"],
      items: [yagni],
      skills: [{ name: "Kotlin Multiplatform", aliases: ["KMP"] }],
    },
  );
  assert.deepEqual(result, [
    { name: "MVVM", kind: "architecture", itemId: null },
    { name: "YAGNI", kind: "practice", itemId: yagni.id },
  ]);
});

test("suggestions: at most twelve, and none from an unreadable answer", () => {
  const context = { skill: { name: "A", aliases: [] }, linked: [], items: [], skills: [] };
  const items = Array.from({ length: 20 }, (_, n) => ({ name: `Item ${n}`, kind: "pattern" }));
  assert.equal(normaliseKnowledge({ items }, context).length, KNOWLEDGE_LIMITS.suggestions);
  assert.deepEqual(normaliseKnowledge(null, context), []);
  assert.deepEqual(normaliseKnowledge({ items: "MVVM" }, context), []);
});
