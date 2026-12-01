import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";

const modelsDir = new URL("../src/models/", import.meta.url);

test("every llmon collection is removed when its person leaves llmon", async () => {
  const registry = await readFile(new URL("owned.ts", modelsDir), "utf8");
  const files = (await readdir(modelsDir)).filter((file) => file.endsWith(".model.ts"));
  assert.ok(files.length > 0);
  for (const file of files) {
    const source = await readFile(new URL(file, modelsDir), "utf8");
    const name = /createCollection<[^>]*>\("(Llmon\w+)"\)/.exec(source)?.[1];
    assert.ok(name, `${file} must declare a Llmon* collection`);
    assert.match(source, /ownerId:/, `${name} records must carry ownerId`);
    const module = file.replace(/\.ts$/, ".js");
    assert.ok(
      registry.includes(`./${module}`),
      `${name} (${file}) is missing from OWNED_COLLECTIONS in models/owned.ts`,
    );
  }
});
