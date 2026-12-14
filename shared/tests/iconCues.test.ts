import assert from "node:assert/strict";
import { test } from "node:test";
import { iconCues, type IconSnapshot } from "../src/index.ts";

const SKILL = "1".repeat(24);
const ROLE = "2".repeat(24);
const ITEM = "3".repeat(24);
const OTHER = "4".repeat(24);

const requirement = (skillId: string | null) => ({
  id: "a".repeat(16),
  skill: "Kubernetes",
  text: "",
  category: "technical" as const,
  mandatory: true,
  target: "independent" as const,
  origin: "manual" as const,
  sources: 0,
  skillId,
});
const skill = (over = {}) =>
  ({ id: SKILL, status: "learning", level: "new", ...over }) as IconSnapshot["skills"][number];
const role = (skillId: string | null, over = {}) =>
  ({
    id: ROLE,
    relation: "target",
    requirements: [requirement(skillId)],
    ...over,
  }) as IconSnapshot["roles"][number];
const item = (over = {}) =>
  ({
    id: ITEM,
    state: "learning",
    skillIds: [],
    roleIds: [],
    ...over,
  }) as IconSnapshot["knowledge"][number];
const snapshot = (over: Partial<IconSnapshot> = {}): IconSnapshot => ({
  skills: [skill()],
  roles: [role(null)],
  knowledge: [item()],
  ...over,
});
const cues = (after: Partial<IconSnapshot>, before: Partial<IconSnapshot> = {}) =>
  Object.fromEntries(iconCues(snapshot(before), snapshot(after)));

test("nothing moves when nothing changed", () => {
  assert.deepEqual(cues({}), {});
});

test("an applied item and an established skill finish", () => {
  assert.deepEqual(cues({ knowledge: [item({ state: "applied" })] }), {
    [ITEM]: { kind: "finished" },
  });
  assert.deepEqual(cues({ skills: [skill({ status: "established" })] }), {
    [SKILL]: { kind: "finished" },
  });
});

test("a skill's new level finishes the target role it completes, not a current one", () => {
  const ready = { skills: [skill({ level: "independent" })] };
  assert.deepEqual(cues({ ...ready, roles: [role(SKILL)] }, { roles: [role(SKILL)] }), {
    [ROLE]: { kind: "finished" },
  });
  const current = [role(SKILL, { relation: "current" })];
  assert.deepEqual(cues({ ...ready, roles: current }, { roles: current }), {});
});

test("a new link moves the skill or role it was made to, once for several links", () => {
  const second = item({ id: OTHER, skillIds: [SKILL], roleIds: [ROLE] });
  assert.deepEqual(cues({ knowledge: [item({ skillIds: [SKILL] }), second] }), {
    [SKILL]: { kind: "merged", part: "knowledge" },
    [ROLE]: { kind: "merged", part: "knowledge" },
  });
  assert.deepEqual(cues({ roles: [role(SKILL)] }), { [ROLE]: { kind: "merged", part: "skill" } });
});

test("a role added with a linked skill merges", () => {
  assert.deepEqual(cues({ roles: [role(SKILL)] }, { roles: [] }), {
    [ROLE]: { kind: "merged", part: "skill" },
  });
});

test("finished wins over merged", () => {
  const after = {
    skills: [skill({ status: "established" })],
    knowledge: [item({ skillIds: [SKILL] })],
  };
  assert.deepEqual(cues(after), { [SKILL]: { kind: "finished" } });
});

test("removed links, deleted records and records added as finished stay still", () => {
  assert.deepEqual(cues({}, { knowledge: [item({ skillIds: [SKILL] })] }), {});
  assert.deepEqual(cues({}, { roles: [role(SKILL)] }), {});
  assert.deepEqual(cues({ knowledge: [], skills: [], roles: [] }), {});
  assert.deepEqual(cues({ knowledge: [item({ skillIds: [OTHER] })] }), {});
  const added = item({ id: OTHER, state: "applied" });
  assert.deepEqual(cues({ knowledge: [item(), added] }), {});
});
