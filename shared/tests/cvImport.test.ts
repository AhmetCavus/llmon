import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CV_IMPORT_LIMITS,
  cvImportRequestSchema,
  isKnownExperience,
  mergeSuggestions,
  normaliseSuggestions,
  presentSkill,
  readMonth,
  splitCvText,
} from "../src/cvImport.ts";

const CV = `Mara Linden, Köln
Juniper Health GmbH, Mobile Engineer, 03/2022 – 2024
Built native Android camera features for a health app with CameraX and Kotlin.
Kite Transit AG, Android Engineer, 2019 – heute
TalkBack semantics for ticket purchase.`;

test("months are read in common CV notations", () => {
  assert.equal(readMonth("2023-4", "start"), "2023-04");
  assert.equal(readMonth("04/2023", "start"), "2023-04");
  assert.equal(readMonth("März 2023", "start"), "2023-03");
  assert.equal(readMonth("2023", "end"), "2023-12");
  assert.equal(readMonth("soon", "start"), null);
});

test("suggestions keep what the text contains and drop what it does not", () => {
  const suggestions = normaliseSuggestions(
    {
      experience: [
        {
          organization: "Juniper Health GmbH",
          role: "Mobile Engineer",
          start: "03/2022",
          end: "2024",
          description: "Native Android camera features.",
          skills: ["Android", "camera APIs", "Kubernetes", "android"],
          quote: "Built native Android camera features for a health app",
        },
        {
          organization: "Kite Transit AG",
          role: "Android Engineer",
          start: "2019",
          end: "heute",
          description: "",
          skills: [],
          quote: "Invented passage",
        },
        // Invented organisation and role: dropped.
        { organization: "Globex", role: "CTO", start: "2010", end: "2012", skills: [] },
        // Invented year: the date is cleared, the entry stays.
        { organization: "Kite Transit", role: "Lead", start: "2015", end: "2016", skills: [] },
        "not an object",
      ],
      skills: [
        { name: "CameraX", quote: "with CameraX and Kotlin" },
        { name: "Rust", quote: "" },
        { name: "camerax", quote: "" },
      ],
    },
    CV,
  );
  assert.equal(suggestions.experience.length, 3);
  const [juniper, kite, lead] = suggestions.experience;
  assert.deepEqual([juniper!.start, juniper!.end, juniper!.ongoing], ["2022-03", "2024-12", false]);
  assert.deepEqual(juniper!.skills, ["Android", "camera APIs"]);
  assert.match(juniper!.quote, /native Android camera/);
  assert.deepEqual([kite!.ongoing, kite!.end, kite!.quote], [true, null, ""]);
  assert.deepEqual([lead!.start, lead!.end], [null, null]);
  assert.deepEqual(
    suggestions.skills.map((skill) => skill.name),
    ["CameraX"],
  );
  assert.deepEqual(normaliseSuggestions("garbage", CV), { experience: [], skills: [] });
});

test("long CVs are split at line breaks with an overlap", () => {
  const line = (n: number) => `Line ${String(n).padStart(4, "0")} ${"x".repeat(60)}`;
  const text = Array.from({ length: 600 }, (_, n) => line(n)).join("\n");
  const parts = splitCvText(text, 12_000, 800);
  assert.ok(parts.length >= 4);
  for (const part of parts) {
    assert.ok(part.length <= 12_000);
    assert.match(part, /^Line \d{4}/, "parts start at a line");
  }
  for (let index = 1; index < parts.length; index += 1) {
    const lastOfPrevious = parts[index - 1]!.split("\n").at(-1)!;
    assert.ok(parts[index]!.includes(lastOfPrevious), "each part repeats the previous end");
  }
  assert.deepEqual(splitCvText("short"), ["short"]);
  assert.ok(
    !cvImportRequestSchema.safeParse({ text: "x".repeat(CV_IMPORT_LIMITS.minText - 1) }).success,
  );
});

test("entries seen twice through the overlap are merged, skills once", () => {
  const part = (description: string, skills: string[]) => ({
    experience: [
      {
        organization: "Juniper Health GmbH",
        role: "Mobile Engineer",
        start: "2022-03" as const,
        end: null,
        ongoing: false,
        description,
        skills,
        quote: "",
      },
    ],
    skills: [{ name: "Kotlin", quote: "" }],
  });
  const merged = mergeSuggestions([
    part("Camera.", ["Android"]),
    {
      ...part("Camera features for a health app.", ["android", "CameraX"]),
      experience: [
        {
          ...part("", []).experience[0]!,
          organization: "Juniper Health",
          description: "Camera features for a health app.",
          skills: ["android", "CameraX"],
        },
      ],
    },
  ]);
  assert.equal(merged.experience.length, 1);
  assert.equal(merged.experience[0]!.description, "Camera features for a health app.");
  assert.deepEqual(merged.experience[0]!.skills, ["Android", "CameraX"]);
  assert.deepEqual(
    merged.skills.map((skill) => skill.name),
    ["Kotlin", "Android", "CameraX"],
  );
});

test("suggested skills already in the profile are found by alias", () => {
  const profile = [{ name: "Kotlin Multiplatform", aliases: ["KMP"] }];
  assert.ok(presentSkill({ name: "kmp" }, profile));
  assert.ok(presentSkill({ name: "kotlin multiplatform" }, profile));
  assert.equal(presentSkill({ name: "Swift" }, profile), undefined);
  assert.ok(
    isKnownExperience({ organization: "juniper health", start: "2022-03" }, [
      { organization: "Juniper Health GmbH", start: "2022-03" },
    ]),
  );
});
