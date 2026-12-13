// The run record and its one next step: "no progress" only when the same measurement
// fails the same checks twice; a run that stops writes its own record.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fingerprint, lastFailed, recordRun, recordStopped, unchanged } from "../measure/record.mjs";

const home = process.cwd();
let folder;
beforeEach(() => {
  folder = realpathSync(mkdtempSync(path.join(tmpdir(), "pomeranian-record-")));
  process.chdir(folder);
});
afterEach(() => process.chdir(home));

const report = (...failing) => ({
  fail: failing.length,
  warn: 0,
  widths: [{ width: 390, states: { "as loaded": { fail: Object.fromEntries(failing.map((name) => [name, ["x"]])), warn: {}, info: {} } } }],
});
const options = (extra = {}) => ({ url: "http://127.0.0.1/", widths: [390], steps: null, ...extra });
const record = () => JSON.parse(readFileSync(path.join(folder, ".pomeranian", "measure-last.json"), "utf8"));
const NO_PROGRESS = /no progress/;

test("the first failing run names the first check to fix", () => {
  assert.match(
    recordRun(report("text under 12 px"), options(), 1),
    /^Next: fix "text under 12 px", then run this again: it measures what failed first/,
  );
  assert.equal(record().exit, 1);
  assert.deepEqual(record().failing, ["text under 12 px"]);
});

test("the same measurement failing the same checks twice is no progress", () => {
  recordRun(report("a", "b"), options(), 1);
  assert.match(recordRun(report("b", "a"), options(), 1), NO_PROGRESS);
});

test("a fix that changes what fails is progress", () => {
  recordRun(report("a", "b"), options(), 1);
  assert.doesNotMatch(recordRun(report("a"), options(), 1), NO_PROGRESS);
});

test("fewer failing items under the same checks is progress", () => {
  const many = {
    ...report("contrast"),
    widths: [{ width: 390, states: { "as loaded": { fail: { contrast: ["a", "b", "c"] }, warn: {}, info: {} } } }],
  };
  recordRun(many, options(), 1);
  assert.doesNotMatch(recordRun(report("contrast"), options(), 1), NO_PROGRESS);
  assert.match(recordRun(report("contrast"), options(), 1), NO_PROGRESS);
});

test("another width, dark or another page is a new measurement", () => {
  recordRun(report("a"), options(), 1);
  assert.doesNotMatch(recordRun(report("a"), options({ widths: [1280] }), 1), NO_PROGRESS);
  assert.doesNotMatch(recordRun(report("a"), options({ widths: [1280], dark: true }), 1), NO_PROGRESS);
  assert.doesNotMatch(recordRun(report("a"), options({ widths: [1280], dark: true, url: "http://127.0.0.1/b" }), 1), NO_PROGRESS);
});

test("a changed steps file is a new measurement", () => {
  const steps = path.join(folder, "walk.mjs");
  writeFileSync(steps, "export default async () => {};");
  recordRun(report("a"), options({ steps }), 1);
  writeFileSync(steps, "export default async ({ check }) => check('x');");
  assert.doesNotMatch(recordRun(report("a"), options({ steps }), 1), NO_PROGRESS);
});

test("a clean run leads to the walk, then to the review", () => {
  assert.match(recordRun(report(), options(), 0), /--steps/);
  const steps = path.join(folder, "walk.mjs");
  writeFileSync(steps, "export default async () => {};");
  assert.match(recordRun(report(), options({ steps }), 0), /pomeranian-review/);
});

test("a run that stops replaces the record, so an older one never stands in for it", () => {
  recordRun(report(), options(), 0);
  recordStopped("--steps: walk.mjs does not exist");
  assert.equal(record().exit, 2);
  assert.equal(record().states, 0);
});

test("the record fingerprints the project it was run from, and its own writes leave that alone", () => {
  writeFileSync(path.join(folder, "app.tsx"), "x");
  recordRun(report(), options(), 0);
  const { project } = record();
  assert.equal(project.folder, folder);
  assert.equal(project.fingerprint, fingerprint(folder));
  recordRun(report(), options(), 0);
  assert.equal(record().project.fingerprint, project.fingerprint);
  writeFileSync(path.join(folder, "app.tsx"), "changed");
  assert.notEqual(fingerprint(folder), project.fingerprint);
});

test("the record keeps each check the steps ran, and the widths where its state failed", () => {
  const ran = report();
  ran.widths[0].states["run saved"] = { fail: { "text under 12 px": ["x"] }, warn: {}, info: {} };
  recordRun(ran, options(), 1, { 390: { checks: new Set(["as loaded", "run saved"]) } });
  assert.deepEqual(record().walked, { "as loaded": { ran: [390], failed: [] }, "run saved": { ran: [390], failed: [390] } });
});

test("housekeeping dot-files (.gitignore) leave the fingerprint alone; a source change does not", () => {
  writeFileSync(path.join(folder, "app.css"), "a{}");
  const before = fingerprint(folder);
  writeFileSync(path.join(folder, ".gitignore"), "node_modules\n");
  assert.equal(fingerprint(folder), before);
  writeFileSync(path.join(folder, "app.css"), "a{color:red}");
  assert.notEqual(fingerprint(folder), before);
});

// A report with one state per width: `failing` names the widths whose state fails.
const widthsReport = (widths, failing) => ({
  fail: failing.length,
  warn: 0,
  widths: widths.map((width) => ({
    width,
    states: { home: { fail: failing.includes(width) ? { contrast: ["x"] } : {}, warn: {}, info: {} } },
  })),
});

test("the record keeps what failed per width, with the passes that failed, for a recheck", () => {
  recordRun(widthsReport([1280, 390], [390]), options({ widths: [1280, 390] }), 1, {}, { 390: ["sweep"] });
  assert.deepEqual(lastFailed(options({ widths: [1280, 390] })), { 390: { states: ["home"], passes: ["sweep"] } });
  assert.deepEqual(
    lastFailed(options({ widths: [390] })),
    { 390: { states: ["home"], passes: ["sweep"] } },
    "a recheck may name fewer widths",
  );
});

test("a run of another address, or measured another way, is nothing to recheck", () => {
  recordRun(widthsReport([390], [390]), options(), 1);
  assert.equal(lastFailed(options({ url: "http://127.0.0.1/other" })), null);
  assert.equal(lastFailed(options({ dark: true })), null);
});

test("a clean recheck is marked as one and asks for the full run", () => {
  recordRun(widthsReport([1280, 390], [390]), options({ widths: [1280, 390] }), 1);
  assert.match(recordRun(widthsReport([390], []), options({ recheck: true }), 0), /Run the full measure once/);
  assert.equal(record().recheck, true);
  assert.deepEqual(lastFailed(options()), {});
});

test("a check that fails three runs in a row, among others that come and go, is a stop", () => {
  recordRun(report("stuck", "a"), options(), 1);
  assert.doesNotMatch(recordRun(report("stuck", "b"), options(), 1), /stop measuring/);
  assert.match(recordRun(report("stuck", "c"), options(), 1), /^Next: stop measuring for "stuck": it has failed 3 runs in a row/);
  assert.deepEqual(record().streaks, { c: 1, stuck: 3 });
  assert.equal(record().count, 3);
});

test("a check that passes once starts its count again, and another address starts everything again", () => {
  recordRun(report("flaky"), options(), 1);
  recordRun(report("other"), options(), 1);
  recordRun(report("flaky"), options(), 1);
  assert.equal(record().streaks.flaky, 1);
  recordRun(report("flaky"), options({ url: "http://127.0.0.1/other" }), 1);
  assert.deepEqual([record().count, record().streaks.flaky], [1, 1]);
});

test("what failed is still known after the flags change, and forgotten for another address", () => {
  recordRun(report("a"), options({ scale: [14, 16] }), 1);
  assert.deepEqual(Object.keys(lastFailed(options({ scale: [13, 16, 20] }))), ["390"]);
  assert.equal(lastFailed(options({ url: "http://127.0.0.1/other" })), null);
});

test("five failing measures in a row is a stop, whatever failed each time; a pass starts the count again", () => {
  for (const check of ["a", "b", "c", "d"]) assert.doesNotMatch(recordRun(report(check), options(), 1), /^Next: stop\./);
  assert.match(recordRun(report("e"), options(), 1), /^Next: stop\. This build has failed 5 measures in a row/);
  recordRun(report(), options(), 0);
  assert.equal(record().failingRuns, 0);
  assert.doesNotMatch(recordRun(report("f"), options(), 1), /^Next: stop\./);
});

test("several failing checks are fixed in one round, then measured once", () => {
  assert.match(recordRun(report("a", "b", "c"), options(), 1), /^Next: fix all 3 failing checks above, then run this once/);
});

test("five failing measures in a row stop the build, even on the same check, and a passing recheck does not end the run", () => {
  let line;
  for (let n = 0; n < 5; n++) line = recordRun(report("a"), options(), 1);
  assert.match(line, /^Next: stop\. This build has failed 5 measures in a row/);
  recordRun(report(), { ...options(), recheck: true }, 0);
  assert.match(recordRun(report("b"), options(), 1), /^Next: stop\. This build has failed 6 measures/);
});

test("the same passing measure of unchanged files answers from its record; a changed file, flag or failing run does not", () => {
  writeFileSync(path.join(folder, "index.html"), "<p>one</p>");
  recordRun(report(), options(), 0);
  assert.equal(unchanged(options())?.exit, 0);
  assert.equal(unchanged(options({ widths: [390, 1280] })), null);
  assert.equal(unchanged(options({ url: "http://127.0.0.1/other" })), null);
  // A stricter or differently configured run is measured, never answered from the lighter one.
  assert.equal(unchanged(options({ axe: true })), null);
  assert.equal(unchanged(options({ ready: "#app" })), null);
  assert.equal(unchanged(options({ har: "out.har" })), null);
  writeFileSync(path.join(folder, "limits.json"), "{}");
  assert.equal(unchanged(options({ config: "limits.json" })), null);
  writeFileSync(path.join(folder, "index.html"), "<p>two, longer</p>");
  assert.equal(unchanged(options()), null);
  recordRun(report("a"), options(), 1);
  assert.equal(unchanged(options()), null);
});
