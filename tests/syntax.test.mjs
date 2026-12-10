/**
 * Every browser script has to parse as an ES module.
 *
 * The rest of the suite only imports board-core.js, so a syntax error in
 * app.js (a stray top-level `return`, a missing `});`) left the deployed board
 * dead while all 29 tests stayed green. Parsing each entry point here is what
 * turns that class of mistake into a failing test.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, extname } from "node:path";

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const modules = readdirSync(root)
  .filter((name) => extname(name) === ".js")
  .sort();

test("there is at least one browser entry point to check", () => {
  assert.ok(modules.length >= 2, `expected app.js and board-core.js, found ${modules.length}`);
});

for (const name of modules) {
  test(`${name} parses as an ES module`, () => {
    const source = readFileSync(join(root, name), "utf8");
    const result = spawnSync(process.execPath, ["--input-type=module", "--check"], {
      input: source,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, `${name} does not parse:\n${result.stderr}`);
  });
}

test("the clear-board button the script binds to exists in the markup", () => {
  const markup = readFileSync(join(root, "index.html"), "utf8");
  const script = readFileSync(join(root, "app.js"), "utf8");
  const ids = [...script.matchAll(/\$\("([A-Za-z][\w-]*)"\)/g)].map((m) => m[1]);
  const missing = [...new Set(ids)].filter((id) => !markup.includes(`id="${id}"`));
  assert.deepEqual(missing, [], `app.js binds to ids that index.html does not define: ${missing.join(", ")}`);
});
