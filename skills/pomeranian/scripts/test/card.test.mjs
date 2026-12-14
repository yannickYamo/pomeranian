// The card: the guide's own sections for one job, the form and table ones only when the page has them.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { card, section, sectionsFor } from "../card.mjs";

test("a section is cut from its heading to the next one, and a missing one is empty", () => {
  const text = "# T\n\n## 1. One\na\nb\n\n## 2. Two\nc\n";
  assert.equal(section(text, "1."), "## 1. One\na\nb");
  assert.equal(section(text, "2."), "## 2. Two\nc");
  assert.equal(section(text, "3."), "");
});

test("a form, a table and a dialog each add their section; a plain page adds none", () => {
  const names = (markup) => sectionsFor(markup).map(([file, start]) => `${path.basename(file)} ${start}`);
  const plain = names("<main><p>hello</p></main>");
  assert.ok(!plain.some((name) => name.startsWith("forms-and-tables")));
  assert.ok(names("<input name=q>").includes("forms-and-tables.md 2."));
  assert.ok(names("<table></table>").includes("forms-and-tables.md 3."));
  assert.equal(names('<div role="dialog">').length, plain.length + 1);
  assert.equal(new Set(names("<form><table><dialog>")).size, names("<form><table><dialog>").length);
});

test("the card is the guide's own text; a section the guide has lost is named", () => {
  const whole = card("<p>plain</p>");
  assert.match(whole, /^\[references\/customer\.md\]\n## 1\. /);
  assert.doesNotMatch(whole, /was not found in the guide/);
  assert.ok(whole.split(/\s+/).length < 4500, "the card stays a fraction of the guide");
  const guide = mkdtempSync(path.join(os.tmpdir(), "guide-"));
  for (const dir of ["references", "optional"]) mkdirSync(path.join(guide, dir));
  for (const file of ["customer", "screens", "look", "delight"])
    writeFileSync(path.join(guide, "references", `${file}.md`), "## 1. Kept\nx\n");
  writeFileSync(path.join(guide, "optional", "verify.md"), "# empty\n");
  assert.match(card("", guide), /\[optional\/verify\.md\] section "The steps file" was not found in the guide/);
});
