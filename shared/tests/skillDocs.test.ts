import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DOC_LIMITS,
  docsOutline,
  limitPassages,
  namesSkill,
  passagesOf,
  searchDocs,
  skillDocSaveSchema,
  type DocPassage,
} from "../src/skillDocs.ts";

const KMP = "64b000000000000000000001";
const JAVA = "64b000000000000000000002";
const doc = (label: string, text: string, id = "64d000000000000000000001", skillId = KMP) => ({
  id,
  skillId,
  label,
  text,
});
const names: Record<string, string[]> = {
  [KMP]: ["Kotlin Multiplatform", "KMP"],
  [JAVA]: ["Java"],
};
const passages = (...docs: ReturnType<typeof doc>[]): DocPassage[] =>
  docs.flatMap((entry) => passagesOf(entry, names[entry.skillId]!));

const GUIDE = `# KMP guide
Shared code lives in commonMain.

## expect and actual
An expect declaration states an API in commonMain.

Every platform source set provides the actual declaration with the same package.

\`\`\`kotlin
# not a heading
expect fun platformName(): String
\`\`\`

## Gradle
Apply the multiplatform plugin and list the targets.`;

test("an entry needs a label and text within the limits; the text is kept as entered", () => {
  const text = "  # Title\r\n\n```\n  code\n```\n";
  assert.deepEqual(skillDocSaveSchema.parse({ label: " Guide ", text }), { label: "Guide", text });
  const code = (input: unknown) => {
    const result = skillDocSaveSchema.safeParse(input);
    return result.success ? "ok" : result.error.issues[0]!.message;
  };
  assert.equal(code({ label: " ", text: "x" }), "required");
  assert.equal(code({ label: "x", text: " \n " }), "required");
  assert.equal(code({ label: "x".repeat(81), text: "x" }), "too_long");
  assert.equal(code({ label: "x", text: "x".repeat(20_000) }), "ok");
  assert.equal(code({ label: "x", text: "x".repeat(20_001) }), "too_long");
});

test("entries split at headings; code blocks stay whole and hold no headings", () => {
  const result = passages(doc("Guide", GUIDE));
  assert.deepEqual(
    result.map((passage) => passage.heading),
    ["KMP guide", "expect and actual", "Gradle"],
  );
  assert.match(result[1]!.text, /# not a heading\nexpect fun platformName/);
  assert.equal(passages(doc("Only headings", "# One\n## Two"))[0]!.text, "# One\n## Two");
});

test("long paragraphs, lines and code are cut without losing text", () => {
  const lines = Array.from({ length: 120 }, (_, n) => `val line${n} = compute(${n})`).join("\n");
  const texts = [
    lines,
    `\`\`\`\n${lines}\n\`\`\``,
    Array.from({ length: 900 }, (_, n) => `word${n}`).join(" "),
    "x".repeat(5_000),
  ];
  for (const text of texts) {
    const result = passages(doc("Long", text));
    assert.ok(result.length > 1);
    assert.ok(result.every((passage) => passage.text.length <= DOC_LIMITS.passage));
    const strip = (value: string) => value.replace(/\s+/g, "");
    assert.equal(strip(result.map((passage) => passage.text).join("")), strip(text));
  }
});

test("a passage keeps its key while another part of the entry is edited", () => {
  const before = passages(doc("Guide", GUIDE));
  const after = passages(doc("Guide", GUIDE.replace("list the targets", "list every target")));
  assert.equal(after[0]!.key, before[0]!.key);
  assert.equal(after[1]!.key, before[1]!.key);
  assert.notEqual(after[2]!.key, before[2]!.key);
  assert.notEqual(passages(doc("Renamed", GUIDE))[0]!.key, before[0]!.key);
});

test("search finds the fitting passage, in English and German, also by a word's beginning", () => {
  const german = doc(
    "Spickzettel",
    "## Nebenläufigkeit\nCoroutinen laufen in einem Scope.\n\n## Prüfungen\nTests für Deklarationen schreiben.",
    "64d000000000000000000002",
  );
  const all = passages(doc("Guide", GUIDE), german);
  const first = (question: string) => searchDocs(all, { question })[0]?.heading;
  assert.equal(first("Where do I put actual declarations?"), "expect and actual");
  assert.equal(first("Wie funktioniert die Nebenlaufigkeit?"), "Nebenläufigkeit");
  assert.equal(first("Wie teste ich eine Deklaration?"), "Prüfungen");
  assert.deepEqual(searchDocs(all, { question: "What is planned for tomorrow?" }), []);
  assert.deepEqual(searchDocs(all, { question: "Was steht heute an?" }), []);
  assert.deepEqual(searchDocs([], { question: "actual" }), []);
});

test("a word in the heading or label outranks the same word in the text", () => {
  const all = passages(
    doc("Notes", "## Other\nThe plugin sits next to the signing block."),
    doc("Notes", "## Signing\nUse the release certificate.", "64d000000000000000000002"),
  );
  assert.equal(searchDocs(all, { question: "signing" })[0]!.heading, "Signing");
});

test("a skill's own name alone matches nothing, except within that skill", () => {
  const all = passages(doc("Guide", `${GUIDE}\n\nKotlin Multiplatform is stable.`));
  assert.deepEqual(searchDocs(all, { question: "How is my Kotlin Multiplatform going?" }), []);
  assert.ok(searchDocs(all, { question: "Kotlin Multiplatform", within: KMP }).length > 0);
  assert.deepEqual(searchDocs(all, { question: "gradle", within: JAVA }), []);
});

test("passages of the skill in question rank higher, and the previous message still counts", () => {
  const text = "Annotate the test and run it with the build.";
  const all = passages(
    doc("Java testing", text, "64d000000000000000000002", JAVA),
    doc("KMP testing", text),
  );
  assert.equal(searchDocs(all, { question: "annotate a test" })[0]!.skillId, JAVA);
  assert.equal(searchDocs(all, { question: "annotate a test", boost: [KMP] })[0]!.skillId, KMP);

  const guide = passages(doc("Guide", GUIDE));
  const followUp = { question: "Can you give me an example?" };
  assert.deepEqual(searchDocs(guide, followUp), []);
  const previous = "Where do I put actual declarations?";
  assert.equal(
    searchDocs(guide, { ...followUp, background: previous })[0]!.heading,
    "expect and actual",
  );
  const gradle = searchDocs(guide, { question: "And the gradle plugin?", background: previous });
  assert.equal(gradle[0]!.heading, "Gradle", "the current question counts more");
});

test("limits: whole passages up to the count and size, each once", () => {
  const text = Array.from({ length: 12 }, (_, n) => `## Part ${n}\n${"signing ".repeat(90)}`);
  const all = passages(doc("Signing", text.join("\n")));
  const found = searchDocs(all, { question: "signing" });
  assert.equal(found.length, 12);
  assert.equal(limitPassages(found, { passages: 6, characters: 60_000 }).length, 6);
  assert.equal(limitPassages(found, { passages: 6, characters: 2_000 }).length, 2);
  assert.equal(limitPassages([found[0]!, found[0]!], { passages: 6, characters: 6_000 }).length, 1);
});

test("the outline lists every label, then headings while there is room", () => {
  assert.equal(
    docsOutline([
      { label: "KMP guide", text: GUIDE },
      { label: "Notes", text: "plain" },
      { label: "", text: " " },
    ]),
    "- KMP guide\n  - KMP guide\n  - expect and actual\n  - Gradle\n- Notes",
  );
  const many = Array.from({ length: 200 }, (_, n) => `# Heading number ${n} ${"y".repeat(60)}`);
  const outline = docsOutline([
    { label: "Long", text: many.join("\n") },
    { label: "Last", text: "x" },
  ]);
  assert.ok(outline.length <= DOC_LIMITS.outline);
  assert.ok(outline.endsWith("- Last"));
});

test("a skill is named by whole words; short names by their exact spelling", () => {
  const skill = (name: string, ...aliases: string[]) => ({ name, aliases });
  assert.ok(namesSkill("how do I start with kotlin multiplatform?", skill("Kotlin Multiplatform")));
  assert.ok(namesSkill("Is KMP ready?", skill("Kotlin Multiplatform", "KMP")));
  assert.ok(!namesSkill("Javascript", skill("Java")));
  assert.ok(!namesSkill("let it go", skill("Go")));
  assert.ok(namesSkill("Tell me about Go.", skill("Go")));
  assert.ok(namesSkill("C++ or Node.js?", skill("C++")));
  assert.ok(namesSkill("C++ or Node.js?", skill("Node.js")));
  assert.ok(!namesSkill("C++ only", skill("C")));
  assert.ok(!namesSkill("anything", skill("", "")));
});

test("a full set of documentation is searched quickly", () => {
  const vocabulary = Array.from({ length: 4_000 }, (_, n) => `wort${(n * 7919).toString(36)}`);
  let next = 1;
  const word = () => vocabulary[(next = (next * 48271) % 2147483647) % vocabulary.length]!;
  const text = () => {
    let result = "";
    while (result.length < 19_900) {
      result += `${word()}${next % 60 === 0 ? "\n\n" : " "}`;
    }
    return result;
  };
  const docs = Array.from({ length: DOC_LIMITS.docs }, (_, n) =>
    doc(`Entry ${n}`, text(), String(n).padStart(24, "0")),
  );
  const started = performance.now();
  const found = searchDocs(passages(...docs), { question: `${vocabulary[5]} ${vocabulary[9]}` });
  const ms = performance.now() - started;
  console.log(`searched ${DOC_LIMITS.docs} full entries in ${Math.round(ms)} ms`);
  assert.ok(found.length > 0);
  assert.ok(ms < 2_000, `took ${Math.round(ms)} ms`);
});
