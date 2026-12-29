// What a run is told before it spends anything: the house, what is capped, the checkpoint.
import assert from "node:assert/strict";
import { test } from "node:test";
import { budgetNote, checkpointProblems, screenCount, startNotes } from "../measure/start.mjs";

const none = { faces: [], colours: [], kit: [], files: [], references: [] };
const means = "installs, network, image generation allowed";

test("a template in the project is the house, and a second look beside it is a blocker", () => {
  const [house] = startNotes({ means }, { ...none, references: ["design_refs/"], faces: [["Inter", 4]] });
  assert.match(
    startNotes({ means }, { ...none, faces: [["Geist", 1]], colours: ["--background #fff", "--foreground #111"] })[0],
    /^House: none found/,
  );
  assert.match(house, /^House: found \(template and brand files design_refs\/; faces Inter\)\. Build on it/);
  // A brief asking for another look does not remove the house: it competes, and the winner is said first.
  assert.match(house, /the house improved is still one of the directions: a new one is built only when it beats what is there/);
});

test("no house and no reference is said at the start, not found at the end", () => {
  assert.match(startNotes({ means }, none)[0], /^House: none found .* the direction is dealt new/);
  assert.match(startNotes({ means, reference: "the product's own site" }, none)[0], /the brief's Reference is the look to match/);
  assert.match(startNotes({ means, reference: "none" }, none)[0], /dealt new/);
});

test("the Means line is shown as written, and an empty one counts as refused", () => {
  assert.match(startNotes({}, none)[1], /^Capped: the brief's Means line is empty/);
  // Shown, never interpreted: "no image generation needed" and "no image generation" differ by a word.
  for (const line of ["installs allowed; no image generation", "fonts downloaded. No image generation needed.", "image generation: no"])
    assert.match(
      startNotes({ means: line }, none)[1],
      new RegExp(`^Means: ${line.replace(/\.$/, "").replace(/[.]/g, "\\.")}\\. What it withholds`),
    );
});

test("the screens line opens with its count: a number and its noun", () => {
  const counts = (lines) => lines.map(screenCount);
  assert.deepEqual(counts(["17 slides: ...", "one page. Ranked", "Three screens", "the shelf, then the tracker"]), [17, 1, 3, null]);
  assert.deepEqual(counts(["404 page and home", "Ten-year plan page", "one. Leads: the shifts"]), [null, null, null]);
});

test("many screens get a checkpoint; a few, or a look already approved, do not", () => {
  assert.match(startNotes({ means, screens: "17 slides" }, none).at(-1), /^Checkpoint: 17 screens\. Build the system and the first 3/);
  assert.equal(startNotes({ means, screens: "3 screens" }, none).length, 2);
  assert.equal(startNotes({ means, screens: "17 slides", checkpoint: "approved 12 Dec" }, none).length, 2);
});

test("a result on a brief of many screens shows a checkpoint first, unless the look was approved", () => {
  const brief = (extra = "") => `- **Screens:** 17 slides, one idea each\n- **Means:** installs allowed\n${extra}`;
  assert.match(checkpointProblems({ stopped_by: "ship" }, brief())[0], /^the brief has 17 screens and no checkpoint was shown/);
  // A stop the measure asked for, an existing product and a quick pass are not refused.
  assert.deepEqual(checkpointProblems({ stopped_by: "no progress" }, brief()), []);
  assert.deepEqual(checkpointProblems({ stopped_by: "ship" }, brief(), true), []);
  assert.deepEqual(checkpointProblems({ stopped_by: "ship" }, brief("- **Effort:** quick")), []);
  assert.deepEqual(checkpointProblems({ stopped_by: "checkpoint" }, brief()), []);
  assert.deepEqual(checkpointProblems({ stopped_by: "ship" }, brief("- **Checkpoint:** approved 12 Dec")), []);
  assert.deepEqual(checkpointProblems({ stopped_by: "ship" }, "- **Screens:** one page"), []);
});

test("the run's size is said as information: the usual time and measures, how far it is, when a fresh builder pays", () => {
  const note = budgetNote({ page: { minutes: 40, measures: 8 }, component: { minutes: 15, measures: 4 } }, 12, 3);
  assert.match(note, /^Budget, never a limit: a page usually takes about 40 minutes and 8 measures, one component 15 and 4\./);
  assert.match(note, /So far: 12 min since the brief, 3 measure\(s\)\./);
  assert.match(note, /A fresh builder pays from about three separate screens/);
  assert.equal(note.split("\n").length, 1);
});

test("a design file with nothing built on it is a draft: directions are still dealt", () => {
  const draft = { ...none, files: ["DESIGN.md"] };
  assert.match(startNotes({ means }, draft)[0], /^House: DESIGN\.md is here with nothing built on it yet, so it is a draft/);
  // The brief can say the file is the look to match; then it is the house.
  assert.match(startNotes({ means, reference: "DESIGN.md, final" }, draft)[0], /^House: found \(DESIGN\.md\)\. Build on it/);
  // A product built on it (faces and tokens in its styles) is a house whatever the brief says.
  const built = { ...draft, faces: [["Inter", 9]], colours: ["--ink #111", "--ground #fff", "--line #ddd", "--accent #06f"] };
  assert.match(startNotes({ means }, built)[0], /^House: found/);
});

test("what the brief withholds is never made up for by hand", () => {
  assert.match(startNotes({ means: "no image generation." }, none)[1], /never replaced by a picture or a scene written by hand/);
});

test("a named bar is weighed in kind, and a showcase leads edge to edge", () => {
  const notes = (fields) => startNotes({ means, ...fields }, none).slice(2);
  assert.deepEqual(notes({}), []);
  assert.deepEqual(notes({ "the bar": "none", register: "app screen (not a showcase)" }), []);
  const [bar, showcase] = notes({ "the bar": "linear.app, vercel.com.", register: "showcase public page" });
  assert.match(bar, /^Bar: linear\.app, vercel\.com\. One direction meets it in kind .* never set aside as the category's own/);
  assert.match(bar, /come from this subject's own world/);
  assert.match(showcase, /^Showcase: the first screen leads with the world edge to edge/);
});

test("a tool the brief's Tools line names that the router does not know is said", async () => {
  const { toolNotes } = await import("../measure/start.mjs");
  assert.deepEqual(toolNotes({ tools: "motion: gsap-core (the scroll story); charts: floor (two bars)" }), []);
  assert.deepEqual(toolNotes({ tools: "" }), []);
  assert.deepEqual(toolNotes({ tools: "whatever fits the page best" }), []);
  const [note] = toolNotes({ tools: "motion: framer-wizardry (it looked good); look: Taste" });
  assert.match(note, /names "framer-wizardry": no tool this router knows/);
  assert.doesNotMatch(note, /Taste/);
});
