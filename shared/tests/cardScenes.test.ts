import assert from "node:assert/strict";
import { test } from "node:test";
import { normaliseDrawing, normaliseIdeas, SCENE_LIMITS } from "../src/index.ts";

const circle = {
  kind: "circle",
  numbers: [50, 50, 20],
  path: "",
  fill: "main",
  stroke: "none",
  width: 0,
};
const path = { ...circle, kind: "path", numbers: [], path: "M10 50 C 30 20, 70 20, 90 50 Z" };
const shapesOf = (...shapes: object[]) =>
  normaliseDrawing({ groups: [{ motion: "breathe", shapes }] })?.groups[0]?.shapes.length ?? 0;

test("ideas keep the limits, each line once and at most three", () => {
  const idea = (line: string, brief = "a pod") => ({ line, brief });
  assert.deepEqual(normaliseIdeas({ ideas: [idea(" Peas "), idea("peas"), idea("Box")] }), [
    { line: "Peas", brief: "a pod" },
    { line: "Box", brief: "a pod" },
  ]);
  assert.equal(normaliseIdeas({ ideas: ["a", "b", "c", "d"].map((line) => idea(line)) }).length, 3);
  assert.deepEqual(normaliseIdeas({ ideas: [idea("x".repeat(121)), idea("ok", " "), 7] }), []);
  assert.deepEqual(normaliseIdeas(null), []);
});

test("a drawing keeps its valid shapes only", () => {
  assert.equal(shapesOf(circle, path), 2);
  const bad = [
    { ...circle, kind: "script" },
    { ...circle, numbers: [50, 50] },
    { ...circle, numbers: [50, 50, 900] },
    { ...circle, numbers: [50, 50, -5] },
    { ...circle, fill: "url(https://example.com)" },
    { ...circle, fill: "none" },
    { ...path, path: 'M0 0"/><script>alert(1)</script>' },
    { ...path, path: "url(#a)" },
    { ...path, path: `M0 0 ${"L1 1 ".repeat(100)}` },
  ];
  for (const shape of bad) {
    assert.equal(shapesOf(circle, path, shape), 2, JSON.stringify(shape));
  }
});

test("a drawing with too little left is none, a long one is cut and unknown motion is still", () => {
  assert.equal(normaliseDrawing({ groups: [{ motion: "drift", shapes: [circle] }] }), null);
  assert.equal(normaliseDrawing({ groups: "x" }), null);
  assert.equal(shapesOf(...Array(40).fill(circle)), SCENE_LIMITS.shapes);
  const spun = normaliseDrawing({ groups: [{ motion: "explode", shapes: [circle, circle] }] });
  assert.equal(spun?.groups[0]?.motion, "still");
});
