import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FOCUS_PATH,
  focusPath,
  freeFocusPath,
  freeFocusSkillOf,
  focusSessionOf,
  materialsFiltersOf,
  materialsPageOf,
  materialsPath,
} from "../src/focusPaths.ts";
import {
  filterMaterials,
  learnerTags,
  MATERIAL_LIMITS,
  materialAssignSchema,
  materialPageSaveSchema,
  materialSaveSchema,
  mergeTags,
  suggestTags,
  tagKey,
} from "../src/materials.ts";

const id = (n: number) => n.toString(16).padStart(24, "0");
const codes = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.success ? [] : result.error!.issues.map((issue) => issue.message);

test("tags compare without case, spacing or accents and keep the first spelling", () => {
  assert.equal(tagKey("Exam"), tagKey("exam "));
  assert.equal(tagKey("Idée"), tagKey("idee"));
  assert.deepEqual(mergeTags(["idea", "Idea", "  exam  prep "], []), [
    { name: "idea", key: "idea" },
    { name: "exam prep", key: "examprep" },
  ]);
  const known = [{ name: "Exam", key: "exam" }];
  assert.deepEqual(mergeTags(["exam ", "new"], known), [
    { name: "Exam", key: "exam" },
    { name: "new", key: "new" },
  ]);
  assert.deepEqual(mergeTags(["", "  "], known), []);
});

test("the learner's tags are listed once and suggested by their start", () => {
  const tags = learnerTags([
    { tags: [{ name: "Exam", key: "exam" }] },
    {
      tags: [
        { name: "exam", key: "exam" },
        { name: "Idea", key: "idea" },
      ],
    },
  ]);
  assert.deepEqual(
    tags.map((tag) => tag.name),
    ["Exam", "Idea"],
  );
  assert.deepEqual(
    suggestTags(tags, "ex", []).map((tag) => tag.name),
    ["Exam"],
  );
  assert.deepEqual(suggestTags(tags, "ex", ["EXAM"]), []);
  assert.deepEqual(suggestTags(tags, " ", []), []);
});

test("a material keeps its limits", () => {
  const ok = materialSaveSchema.parse({ label: " Recap ", tags: ["a"] });
  assert.deepEqual(ok, {
    kind: "note",
    label: "Recap",
    text: "",
    tags: ["a"],
    sessionId: null,
    skillIds: [],
    roleIds: [],
  });
  assert.deepEqual(codes(materialSaveSchema.safeParse({ label: "  " })), ["required"]);
  assert.deepEqual(
    codes(materialSaveSchema.safeParse({ label: "x".repeat(MATERIAL_LIMITS.label + 1) })),
    ["too_long"],
  );
  assert.deepEqual(
    codes(materialSaveSchema.safeParse({ label: "x", text: "y".repeat(MATERIAL_LIMITS.text + 1) })),
    ["too_long"],
  );
  assert.ok(
    materialSaveSchema.safeParse({ label: "x", text: "y".repeat(MATERIAL_LIMITS.text) }).success,
  );
  const elevenTags = Array.from({ length: MATERIAL_LIMITS.tags + 1 }, (_, n) => `t${n}`);
  assert.deepEqual(codes(materialSaveSchema.safeParse({ label: "x", tags: elevenTags })), [
    "too_many",
  ]);
  assert.deepEqual(
    codes(
      materialSaveSchema.safeParse({ label: "x", tags: ["t".repeat(MATERIAL_LIMITS.tag + 1)] }),
    ),
    ["too_long"],
  );
  assert.deepEqual(codes(materialSaveSchema.safeParse({ label: "x", tags: ["  "] })), ["required"]);
  assert.deepEqual(codes(materialSaveSchema.safeParse({ label: "x", kind: "image" })).length, 1);
  assert.deepEqual(codes(materialAssignSchema.safeParse({ ids: [] })), ["required"]);
});

test("filters combine skill, role and tag", () => {
  const materials = [
    { name: "a", skillIds: [id(1)], roleIds: [id(9)], tags: [{ name: "Exam", key: "exam" }] },
    { name: "b", skillIds: [id(1)], roleIds: [], tags: [] },
    { name: "c", skillIds: [id(2)], roleIds: [id(9)], tags: [{ name: "Exam", key: "exam" }] },
  ];
  const names = (filters: Parameters<typeof filterMaterials>[1]) =>
    filterMaterials(materials, filters).map((material) => material.name);
  assert.deepEqual(names({}), ["a", "b", "c"]);
  assert.deepEqual(names({ skillId: id(1) }), ["a", "b"]);
  assert.deepEqual(names({ tag: "exam " }), ["a", "c"]);
  assert.deepEqual(names({ skillId: id(1), tag: "EXAM" }), ["a"]);
  assert.deepEqual(names({ roleId: id(9), skillId: id(2) }), ["c"]);
  assert.deepEqual(names({ roleId: id(3) }), []);
});

test("focus and materials addresses", () => {
  const session = "65a1b2c3d4e5f60718293a4b";
  assert.equal(focusPath(session), `/education/focus/${session}`);
  assert.ok(FOCUS_PATH.test(focusPath(session)));
  assert.equal(focusSessionOf(focusPath(session)), session);
  assert.equal(focusSessionOf("/education/focus/nope"), null);
  assert.equal(focusSessionOf("/education"), null);
  assert.equal(freeFocusSkillOf(freeFocusPath(session)), session);
  assert.equal(freeFocusSkillOf(focusPath(session)), null);
  assert.equal(materialsPath(), "/materials");
  const path = materialsPath({ skillId: id(1), tag: "exam prep" });
  assert.equal(path, `/materials?skill=${id(1)}&tag=exam+prep`);
  assert.deepEqual(materialsFiltersOf(path.slice(path.indexOf("?"))), {
    skillId: id(1),
    tag: "exam prep",
  });
  assert.deepEqual(materialsFiltersOf(""), {});
  const cards = materialsPath({ skillId: id(1) }, "cards");
  assert.equal(cards, `/materials?page=cards&skill=${id(1)}`);
  const query = new URLSearchParams(cards.slice(cards.indexOf("?")));
  assert.equal(materialsPageOf(query), "cards");
  assert.equal(materialsPath({}, "questions"), "/materials?page=questions");
  assert.equal(materialsPageOf(new URLSearchParams("page=questions")), "questions");
  assert.equal(materialsPageOf(new URLSearchParams("page=nope")), "notes");
});

test("a page is base64 of at most 2 MB within the side limit", () => {
  const parse = (change: object) =>
    materialPageSaveSchema.safeParse({ data: "/9j/", width: 800, height: 600, ...change }).success;
  assert.ok(parse({}));
  assert.ok(parse({ data: "A".repeat(Math.ceil(MATERIAL_LIMITS.pageBytes / 3) * 4) }));
  assert.ok(!parse({ data: "" }));
  assert.ok(!parse({ data: "data:image/jpeg;base64,/9j/" }));
  assert.ok(!parse({ data: "A".repeat(Math.ceil(MATERIAL_LIMITS.pageBytes / 3) * 4 + 4) }));
  assert.ok(!parse({ width: 0 }));
  assert.ok(!parse({ height: MATERIAL_LIMITS.pageEdge + 1 }));
});
