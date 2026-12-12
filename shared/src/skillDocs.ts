import { z } from "zod";
import { identifier, isoTimestamp } from "./contracts.js";
import { SKILL_LIMITS } from "./skills.js";

/**
 * Documentation: reference text a learner keeps with a skill, such as a guide, a cheat sheet or
 * API notes. Unlike materials, passages of it are sent to the model: the assistant, plans and
 * suggested details draw on it. This module holds the contract, how an entry is split into
 * passages and the word search that ranks them. The server searches only through
 * `findPassages` (`server/src/skills/docs.retrieval.ts`), so another ranking can be added there.
 */

export const DOC_LIMITS = {
  label: 80,
  text: 20_000,
  /** Entries of one skill. */
  perSkill: 20,
  /** Entries of one learner, over all skills. */
  docs: 100,
  /** The aimed length of a passage; only its heading and label come on top. */
  passage: 900,
  outline: SKILL_LIMITS.docsOutline,
} as const;

export const skillDocSchema = z.object({
  id: identifier,
  skillId: identifier,
  label: z.string(),
  text: z.string(),
  createdAt: isoTimestamp,
  updatedAt: isoTimestamp,
});
export type SkillDoc = z.infer<typeof skillDocSchema>;

/** An entry as the learner saves it; the text is kept exactly as entered. */
export const skillDocSaveSchema = z.object({
  label: z.string().trim().min(1, "required").max(DOC_LIMITS.label, "too_long"),
  text: z
    .string()
    .max(DOC_LIMITS.text, "too_long")
    .refine((text) => text.trim() !== "", "required"),
});
export type SkillDocSave = z.input<typeof skillDocSaveSchema>;

// ---------------------------------------------------------------------------------------
// Passages

export type DocPassage = {
  /**
   * The entry's id and a hash of the label, heading and text: the same as long as the passage
   * is, so data computed for a passage can be kept under it.
   */
  key: string;
  docId: string;
  skillId: string;
  /** The skill's name, then its aliases. */
  skillNames: readonly string[];
  label: string;
  /** The nearest heading above the passage, or "". */
  heading: string;
  text: string;
};

type Section = { heading: string; blocks: string[] };

const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
const HEADING = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/;

/** The text's sections by Markdown heading, each as paragraphs and whole code blocks. */
function sectionsOf(text: string): Section[] {
  const sections: Section[] = [{ heading: "", blocks: [] }];
  let block: string[] = [];
  let fence = "";
  const endBlock = () => {
    const joined = block.join("\n").trimEnd();
    if (joined.trim()) {
      sections.at(-1)!.blocks.push(joined);
    }
    block = [];
  };
  for (const line of text.split(/\r\n?|\n/)) {
    const marker = FENCE.exec(line)?.[1];
    if (fence) {
      block.push(line);
      const closesFence = marker !== undefined && marker.startsWith(fence);
      if (closesFence) {
        fence = "";
        endBlock();
      }
      continue;
    }
    const heading = HEADING.exec(line)?.[1];
    if (marker) {
      endBlock();
      fence = marker;
      block.push(line);
    } else if (heading) {
      endBlock();
      sections.push({ heading, blocks: [] });
    } else if (line.trim() === "") {
      endBlock();
    } else {
      block.push(line);
    }
  }
  endBlock();
  return sections;
}

/** Cuts a block that is longer than a passage at line ends, and a longer line at spaces. */
function cut(block: string, max: number): string[] {
  if (block.length <= max) {
    return [block];
  }
  const parts: string[] = [];
  let part = "";
  const add = (piece: string, joint: string) => {
    if (part && part.length + joint.length + piece.length > max) {
      parts.push(part);
      part = piece;
    } else {
      part = part ? `${part}${joint}${piece}` : piece;
    }
  };
  for (const line of block.split("\n")) {
    if (line.length <= max) {
      add(line, "\n");
      continue;
    }
    for (const word of line.split(" ")) {
      for (let start = 0; start === 0 || start < word.length; start += max) {
        add(word.slice(start, start + max), start === 0 ? " " : "");
      }
    }
  }
  if (part) {
    parts.push(part);
  }
  return parts;
}

/** A short, stable hash of a text (cyrb53); not for security. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/**
 * An entry as passages: split at its headings, then filled with whole paragraphs and code
 * blocks up to the passage length. The same entry always gives the same passages.
 */
export function passagesOf(
  doc: Pick<SkillDoc, "id" | "skillId" | "label" | "text">,
  skillNames: readonly string[],
): DocPassage[] {
  const passage = (heading: string, text: string): DocPassage => ({
    key: `${doc.id}:${hash(`${doc.label}\n${heading}\n${text}`)}`,
    docId: doc.id,
    skillId: doc.skillId,
    skillNames,
    label: doc.label,
    heading,
    text,
  });
  const sections = sectionsOf(doc.text);
  const result = sections.flatMap((section) => {
    const texts: string[] = [];
    for (const piece of section.blocks.flatMap((block) => cut(block, DOC_LIMITS.passage))) {
      const last = texts.at(-1);
      const fits = last !== undefined && last.length + 2 + piece.length <= DOC_LIMITS.passage;
      if (fits) {
        texts[texts.length - 1] = `${last}\n\n${piece}`;
      } else {
        texts.push(piece);
      }
    }
    return texts.map((text) => passage(section.heading, text));
  });
  if (result.length > 0) {
    return result;
  }
  // Only headings: they are the content.
  return cut(doc.text.trim(), DOC_LIMITS.passage).map((text) => passage("", text));
}

/**
 * The entries' labels and headings, for suggesting a skill's details. Every label is kept;
 * headings follow in order while there is room.
 */
export function docsOutline(docs: readonly Pick<SkillDoc, "label" | "text">[]): string {
  const entries = docs
    .filter((doc) => doc.label.trim() || doc.text.trim())
    .map((doc) => ({
      label: `- ${doc.label.trim() || "(no label)"}`.slice(0, DOC_LIMITS.label + 2),
      headings: sectionsOf(doc.text).flatMap((section) =>
        section.heading ? [`  - ${section.heading.slice(0, 120)}`] : [],
      ),
    }));
  let room = DOC_LIMITS.outline - entries.reduce((sum, entry) => sum + entry.label.length + 1, 0);
  const lines = entries.flatMap((entry) => {
    const headings = entry.headings.filter((heading) => {
      room -= heading.length + 1;
      return room >= 0;
    });
    return [entry.label, ...headings];
  });
  return lines.join("\n").slice(0, DOC_LIMITS.outline);
}

// ---------------------------------------------------------------------------------------
// Searching

/**
 * What to look for. It holds the learner's own words, not keywords, so a search by meaning
 * gets the whole question.
 */
export type DocQuery = {
  question: string;
  /** What the question is about beyond its own words, such as the message before it; counts less. */
  background?: string;
  /** Skills the conversation is about; their passages rank higher. */
  boost?: readonly string[];
  /** Search only this skill's documentation. Its own name then counts as a match. */
  within?: string;
};

/** Common words, and words about llmon itself, that say nothing about a passage. */
const COMMON = new Set(
  `a about after again all also am an and any are as at be because been before being but by can
  could did do does doing done each else for from get give go goes going got had has have having
  he help her here him his how i if in into is it its just know learn learning let like long
  look make many may me mean more most much must my need new next no not now of off on one only
  or other our out over please say says see she should show so some such take tell than that the
  their them then there these they thing things think this those through time to today tomorrow
  too two under up us use used very want was way we week weeks well were what when where which
  while who why will with work works would yes you your docs documentation dokumentation doku
  skill skills
  ab aber alle allem allen aller alles als also am an andere anderen auch auf aus bei beim bin
  bis bist bitte brauche da damit dann das dass dein deine dem den denn der des dich die dies
  diese diesem diesen dieser dieses dir doch dort du durch ein eine einem einen einer eines er
  es etwas euch fur gegen geht gib gibt hab habe haben hat hatte heute hier ich ihr ihre im in
  ist ja jede jeder jetzt kann kannst kein keine konnen kurz lernen mach mache machen macht man
  mehr mein meine meinem meinen meiner mich mir mit morgen muss nach nachste nicht noch nun nur
  ob oder ohne sag sage sagt schon sehr sein seine sich sie sind so soll sollte steht uber um
  und uns unter viel vom von vor wann war warum was welche welchen welcher welches wenn wer
  werden wie will wir wird wo woche wochen zeig zeige zu zum zur zwischen`
    .split(/\s+/)
    .filter(Boolean),
);

const plain = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .replace(/ß/g, "ss")
    .toLowerCase();

/** A text's words in lower case without accents; "c++" and "c#" stay words. */
function wordsOf(text: string): string[] {
  return plain(text).match(/[\p{L}\p{N}]+(?:\+\+|#)?/gu) ?? [];
}

const searchWords = (text: string) =>
  new Set(wordsOf(text).filter((word) => word.length > 1 && !COMMON.has(word)));

/** The same word, or one of at least 5 characters that the other begins with. */
const PREFIX = 5;
const sameWord = (a: string, b: string) =>
  a === b || (a.length >= PREFIX && b.length >= PREFIX && (a.startsWith(b) || b.startsWith(a)));

const HEAD_WEIGHT = 2;
const BOOST = 1.5;
const BACKGROUND_WEIGHT = 0.5;
/** Passages far behind the best one only distract. */
const CUTOFF = 0.25;

/**
 * Word search: the passages that share words with the question, best first. Rare words count
 * more, words in a label or heading count double. A skill's own name alone is no match, so a
 * question about a skill's plan does not pull in its whole documentation.
 */
export function searchDocs(passages: readonly DocPassage[], query: DocQuery): DocPassage[] {
  const candidates = query.within
    ? passages.filter((passage) => passage.skillId === query.within)
    : passages;
  const asked = searchWords(query.question);
  const terms = new Map([...asked].map((word) => [word, 1]));
  for (const word of searchWords(query.background ?? "")) {
    if (!terms.has(word)) {
      terms.set(word, BACKGROUND_WEIGHT);
    }
  }
  if (terms.size === 0 || candidates.length === 0) {
    return [];
  }

  // Each word of the documentation is compared with the question once.
  const matches = new Map<string, readonly string[]>();
  const termsFor = (word: string) => {
    let found = matches.get(word);
    if (!found) {
      found = [...terms.keys()].filter((term) => sameWord(term, word));
      matches.set(word, found);
    }
    return found;
  };
  const count = (text: string) => {
    const counts = new Map<string, number>();
    for (const word of wordsOf(text)) {
      for (const term of termsFor(word)) {
        counts.set(term, (counts.get(term) ?? 0) + 1);
      }
    }
    return counts;
  };
  const found = candidates.map((passage) => ({
    passage,
    body: count(passage.text),
    head: count(`${passage.label} ${passage.heading}`),
  }));
  const rarity = new Map(
    [...terms.keys()].map((term) => {
      const holding = found.filter(({ body, head }) => body.has(term) || head.has(term)).length;
      return [term, Math.log(1 + (found.length - holding + 0.5) / (holding + 0.5))];
    }),
  );
  const ownWords = new Map<string, Set<string>>();
  const isOwnName = (passage: DocPassage, term: string) => {
    let words = ownWords.get(passage.skillId);
    if (!words) {
      words = new Set(passage.skillNames.flatMap(wordsOf));
      ownWords.set(passage.skillId, words);
    }
    return !query.within && words.has(term);
  };

  const boosted = new Set(query.boost ?? []);
  const scored = found.map(({ passage, body, head }, order) => {
    let score = 0;
    for (const [term, weight] of terms) {
      const inHead = head.has(term);
      const matched = (inHead || body.has(term)) && !isOwnName(passage, term);
      if (matched) {
        const times = Math.max(body.get(term) ?? 0, 1);
        const frequency = (times * 2.2) / (times + 1.2);
        score += weight * rarity.get(term)! * frequency * (inHead ? HEAD_WEIGHT : 1);
      }
    }
    return { passage, order, score: boosted.has(passage.skillId) ? score * BOOST : score };
  });
  const best = scored.reduce((max, entry) => Math.max(max, entry.score), 0);
  return scored
    .filter((entry) => entry.score > 0 && entry.score >= best * CUTOFF)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((entry) => entry.passage);
}

export type PassageLimits = { passages: number; characters: number };

/** The first passages that fit the limits, each once. */
export function limitPassages(
  passages: readonly DocPassage[],
  limits: PassageLimits,
): DocPassage[] {
  const seen = new Set<string>();
  const result: DocPassage[] = [];
  let room = limits.characters;
  for (const passage of passages) {
    const size = passageText(passage).length + 2;
    const fits = result.length < limits.passages && size <= room;
    if (fits && !seen.has(passage.key)) {
      seen.add(passage.key);
      result.push(passage);
      room -= size;
    }
  }
  return result;
}

/** A passage as the model reads it: where it comes from, then its text. */
export function passageText(passage: DocPassage): string {
  const source = [passage.skillNames[0], `entry "${passage.label}"`, passage.heading];
  return `[${source.filter(Boolean).join(" · ")}]\n${passage.text}`;
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Whether a text names a skill, by its name or an alias as whole words. Names of up to three
 * characters ("Go", "R", "C#") must be written exactly so.
 */
export function namesSkill(
  text: string,
  skill: { name: string; aliases: readonly string[] },
): boolean {
  return [skill.name, ...skill.aliases].some((name) => {
    const flags = name.length <= 3 ? "u" : "iu";
    return (
      name.trim() !== "" &&
      new RegExp(`(?<![\\p{L}\\p{N}])${escaped(name.trim())}(?![\\p{L}\\p{N}+#])`, flags).test(text)
    );
  });
}
