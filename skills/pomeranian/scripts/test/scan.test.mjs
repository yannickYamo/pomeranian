// The review's scan: each finding once, the product's own faces marked, one short list.
import assert from "node:assert/strict";
import { test } from "node:test";
import { listed, marked, once } from "../scan.mjs";

const at = (width, what = "1.9:1 (need 4.5:1) text #bbb", id = "low-contrast") => ({
  tool: "Impeccable",
  id,
  level: "warning",
  what,
  width,
});

test("a finding seen at two widths is listed once, with both", () => {
  const [one, ...rest] = once([at(1440), at(390), at(390, "2.1:1 (need 4.5:1) text #bbb")]);
  assert.equal(rest.length, 0);
  assert.deepEqual(one.widths, [1440, 390]);
});

test("another rule, or another tool, is another finding", () => {
  assert.equal(once([at(390), at(390, "h1 at 9px", "small-text"), { ...at(390), tool: "Taste" }]).length, 3);
});

test("a finding that names a face the product ships is marked as its choice; others are not", () => {
  const [inter, other] = marked(once([at(390, "overused font: inter on body", "font"), at(390)]), ["Inter"]);
  assert.equal(inter.house, "Inter");
  assert.equal(other.house, null);
  const [cursor] = marked(once([at(390, "interactive element has no pointer cursor", "cursor")]), ["Inter"]);
  assert.equal(cursor.house, null);
});

test("the list puts failures first and names a detector that is not installed", () => {
  const text = listed(marked(once([at(390), { ...at(390, "eyebrow above h1", "eyebrow"), tool: "Taste", level: "fail" }]), []), ["Taste"]);
  const lines = text.split("\n");
  assert.equal(lines[0], "Scan: 2 finding(s), each once.");
  assert.match(lines[1], /^- Taste fail \[eyebrow\]/);
  assert.match(lines[3], /^- Taste: not installed/);
  assert.match(
    listed([], ["Impeccable at 390 px did not run (timed out)"]),
    /^Scan: 0 finding\(s\), each once\.\n- Impeccable at 390 px did not run \(timed out\)$/,
  );
});
