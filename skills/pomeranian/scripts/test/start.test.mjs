// What a run is told before it spends anything: the house, what is capped, the checkpoint.
import assert from "node:assert/strict";
import { test } from "node:test";
import { screenCount, startNotes } from "../measure/start.mjs";

const none = { faces: [], colours: [], kit: [], files: [], references: [] };
const means = "installs, network, image generation allowed";

test("a template in the project is the house, and a second look beside it is a blocker", () => {
  const [house] = startNotes({ means }, { ...none, references: ["design_refs/"], faces: [["Inter", 4]] });
  assert.match(house, /^House: found \(template and brand files design_refs\/; faces Inter\)\. Build on it/);
});

test("no house and no reference is said at the start, not found at the end", () => {
  assert.match(startNotes({ means }, none)[0], /^House: none found .* the direction is dealt new/);
  assert.match(startNotes({ means, reference: "the product's own site" }, none)[0], /the brief's Reference is the look to match/);
  assert.match(startNotes({ means, reference: "none" }, none)[0], /dealt new/);
});

test("a means the brief withholds caps the run, by name", () => {
  assert.match(startNotes({}, none)[1], /^Capped: the brief's Means line is empty/);
  assert.match(startNotes({ means: "installs allowed; no image generation" }, none)[1], /^Capped: the brief refuses image generation/);
  assert.equal(startNotes({ means }, none).length, 1);
});

test("the screens line opens with its count", () => {
  assert.deepEqual(["17 slides: ...", "one page. Ranked", "Three screens", "the shelf, then the tracker"].map(screenCount), [
    17,
    1,
    3,
    null,
  ]);
});

test("many screens get a checkpoint; a few, or a look already approved, do not", () => {
  assert.match(startNotes({ means, screens: "17 slides" }, none).at(-1), /^Checkpoint: 17 screens\. Build the system and the first 3/);
  assert.equal(startNotes({ means, screens: "3 screens" }, none).length, 1);
  assert.equal(startNotes({ means, screens: "17 slides", checkpoint: "approved 12 Dec" }, none).length, 1);
});
