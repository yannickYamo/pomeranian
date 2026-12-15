// What result-check refuses: a shape the schema does not allow, fields that cannot be true
// together, and claims the receipts do not back.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fingerprint } from "../measure/record.mjs";
import {
  contradictions,
  coverageProblems,
  problems,
  schema,
  standing,
  sweepProblems,
  toolProblems,
  unbacked,
} from "../measure/result-rules.mjs";

const good = JSON.parse(readFileSync(new URL("../fixtures/result-good.json", import.meta.url), "utf8"));
const home = process.cwd();
let folder;
let resultFile;
beforeEach(() => {
  folder = realpathSync(mkdtempSync(path.join(tmpdir(), "pomeranian-result-")));
  process.chdir(folder);
  mkdirSync(".pomeranian");
  resultFile = path.join(folder, "result.json");
});
afterEach(() => process.chdir(home));

const runRecord = (fields) => writeFileSync(".pomeranian/measure-last.json", JSON.stringify({ exit: 1, states: 3, ...fields }));
const backed = (fields = {}) => ({ ...good, receipts: { measure: ".pomeranian/measure-last.json" }, ...fields });

test("the fixture result is valid in shape and consistent", () => {
  assert.deepEqual(problems(good, schema), []);
  assert.deepEqual(contradictions(good), []);
});

test("an unknown stop reason and an unknown field are refused", () => {
  assert.match(problems({ ...good, stopped_by: "tired" }, schema).join(), /stopped_by/);
  assert.match(problems({ ...good, extra: 1 }, schema).join(), /unknown field extra/);
});

test("ship cannot stand with blockers, a failing measure or another stop reason", () => {
  const ship = { ...good, verdict: "ship", stopped_by: "ship", blockers: [], measure_exit: 0 };
  assert.deepEqual(contradictions(ship), []);
  assert.match(contradictions({ ...ship, blockers: ["x"] }).join(), /blockers open/);
  assert.match(contradictions({ ...ship, measure_exit: 1 }).join(), /failing measure/);
  // The builder's own "ship" stands only for a prototype or a one-line fix.
  assert.match(contradictions({ ...ship, self_reviewed: true }).join(), /no fresh reader gave the verdict/);
  assert.deepEqual(contradictions({ ...ship, self_reviewed: true, effort: "quick" }), []);
  assert.deepEqual(contradictions({ ...ship, verdict: "not yet", stopped_by: "no reviewer", self_reviewed: true }), []);
  assert.match(contradictions({ ...ship, stopped_by: "no progress" }).join(), /stopped by no progress/);
});

test("a run record that agrees backs the claim", () => {
  runRecord({ exit: 1 });
  assert.deepEqual(unbacked(backed(), resultFile), []);
});

test("a claimed exit the run record contradicts is refused", () => {
  runRecord({ exit: 1 });
  assert.match(unbacked(backed({ measure_exit: 0 }), resultFile).join(), /run record says 1/);
});

test("a record that measured nothing backs nothing, unless the run stopped", () => {
  runRecord({ exit: 1, states: 0 });
  assert.match(unbacked(backed(), resultFile).join(), /measured no state/);
  runRecord({ exit: 2, states: 0 });
  assert.deepEqual(unbacked(backed({ measure_exit: 2 }), resultFile), []);
});

test("a missing or unreadable record is refused", () => {
  assert.match(unbacked(backed(), resultFile).join(), /cannot be read/);
  writeFileSync(".pomeranian/measure-last.json", "{not json");
  assert.match(unbacked(backed(), resultFile).join(), /cannot be read/);
});

test("a folder or an empty path is not a receipt", () => {
  runRecord({});
  for (const judge of ["", ".", folder])
    assert.match(
      unbacked(backed({ receipts: { measure: ".pomeranian/measure-last.json", judges: [judge] } }), resultFile).join(),
      /does not exist/,
    );
  assert.match(unbacked(backed({ receipts: { measure: "." } }), resultFile).join(), /cannot be read/);
});

test("a ship by a fresh reviewer names the reviewer's report", () => {
  runRecord({ exit: 0 });
  const ship = backed({ verdict: "ship", stopped_by: "ship", blockers: [], measure_exit: 0, self_reviewed: false });
  assert.match(unbacked(ship, resultFile).join(), /names no judge report/);
  writeFileSync(".pomeranian/judge-walk.md", "ship");
  assert.deepEqual(unbacked({ ...ship, receipts: { ...ship.receipts, judges: [".pomeranian/judge-walk.md"] } }, resultFile), []);
});

test("a result claiming a measure with receipts but no record is refused", () => {
  assert.match(unbacked({ ...good, receipts: { judges: [] } }, resultFile).join(), /names no run record/);
});

test("a receipt is found beside the result too", () => {
  const elsewhere = realpathSync(mkdtempSync(path.join(tmpdir(), "pomeranian-elsewhere-")));
  mkdirSync(path.join(elsewhere, ".pomeranian"));
  writeFileSync(path.join(elsewhere, ".pomeranian/measure-last.json"), JSON.stringify({ exit: 1, states: 2 }));
  assert.deepEqual(unbacked(backed(), path.join(elsewhere, "result.json")), []);
});

// The status a caller accepts or not: verified needs a clean measure that walked a journey,
// on the project as it is now, and a fresh judge's ship written after it; one of the two is
// provisional; neither, unverified.
const shipped = (fields = {}) =>
  backed({
    verdict: "ship",
    stopped_by: "ship",
    blockers: [],
    measure_exit: 0,
    self_reviewed: false,
    files_written: ["app.tsx"],
    receipts: { measure: ".pomeranian/measure-last.json", judges: [".pomeranian/judge-walk.md"] },
    ...fields,
  });
const later = (file, seconds) => utimesSync(file, new Date(Date.now() + seconds * 1000), new Date(Date.now() + seconds * 1000));
// A clean run record of the project as it is now, with a walk.
const measuredNow = (fields = {}) =>
  runRecord({
    exit: 0,
    at: new Date().toISOString(),
    steps: { file: "walk.mjs", sha256: "0" },
    project: { folder, fingerprint: fingerprint(folder) },
    ...fields,
  });

test("a clean measure of another project does not verify this one", () => {
  writeFileSync("app.tsx", "x");
  const elsewhere = mkdtempSync(path.join(tmpdir(), "other-"));
  writeFileSync(path.join(elsewhere, "app.tsx"), "y");
  measuredNow({ project: { folder: elsewhere, fingerprint: fingerprint(elsewhere) } });
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship\n- all checks pass");
  const { status, why } = standing(shipped(), resultFile);
  assert.equal(status, "provisional");
  assert.match(why.join(), /measured another project/);
});

test("a clean measure along a journey and a fresh judge's ship after it is verified", () => {
  writeFileSync("app.tsx", "x");
  measuredNow();
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship\n- all checks pass");
  assert.deepEqual(standing(shipped(), resultFile), { status: "verified", why: [] });
});

test("a file changed after the measure leaves it unmeasured, whatever files_written says", () => {
  writeFileSync("app.tsx", "x");
  measuredNow();
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship");
  writeFileSync("other.css", "y");
  const { status, why } = standing(shipped({ files_written: [] }), resultFile);
  assert.equal(status, "provisional");
  assert.match(why.join(), /files changed after the measure/);
});

test("the run record, tools' caches and node_modules do not count as the project", () => {
  writeFileSync("app.tsx", "x");
  measuredNow();
  mkdirSync(".cache");
  writeFileSync(".cache/x", "1");
  mkdirSync("node_modules");
  writeFileSync("node_modules/y", "1");
  writeFileSync(".pomeranian/result.json", "{}");
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship");
  assert.equal(standing(shipped(), resultFile).status, "verified");
});

test("a recheck of what had failed is not the proof", () => {
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship");
  measuredNow({ recheck: true });
  const { status, why } = standing(shipped(), resultFile);
  assert.notEqual(status, "verified");
  assert.match(why.join(), /recheck of what had failed/);
});

test("a measure with no walk, or no fingerprint, is not a verified measure", () => {
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship");
  measuredNow({ steps: null });
  assert.match(standing(shipped(), resultFile).why.join(), /walked no journey/);
  measuredNow({ project: { folder, fingerprint: null } });
  assert.match(standing(shipped(), resultFile).why.join(), /no project fingerprint/);
});

test("a judge report older than the measure does not count", () => {
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship");
  later(".pomeranian/judge-walk.md", -60);
  measuredNow();
  const { status, why } = standing(shipped(), resultFile);
  assert.equal(status, "provisional");
  assert.match(why.join(), /older than the measure/);
});

test("a project too large to fingerprint gives no fingerprint", () => {
  writeFileSync("a", "1");
  writeFileSync("b", "1");
  assert.equal(fingerprint(folder, 1), null);
  assert.match(fingerprint(folder), /^[0-9a-f]{64}$/);
});

test("a rebuild after the measure leaves the fingerprint alone; a source change does not", () => {
  writeFileSync("page.html", "1");
  const before = fingerprint(folder);
  mkdirSync("dist", { recursive: true });
  writeFileSync("dist/page.html", "2");
  assert.equal(fingerprint(folder), before);
  writeFileSync("page.html", "22");
  assert.notEqual(fingerprint(folder), before);
});

test("self-reviewed, an empty judge report or no measure is at most provisional", () => {
  measuredNow();
  writeFileSync(".pomeranian/judge-walk.md", "");
  assert.equal(standing(shipped({ self_reviewed: true }), resultFile).status, "provisional");
  assert.match(standing(shipped(), resultFile).why.join(), /does not open with Verdict: ship/);
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship");
  const unmeasured = shipped({ measure_exit: null, not_verified: ["a native app"], receipts: { judges: [".pomeranian/judge-walk.md"] } });
  assert.deepEqual(standing(unmeasured, resultFile), { status: "provisional", why: ["not measured"] });
  assert.equal(standing(shipped({ receipts: undefined, self_reviewed: true }), resultFile).status, "unverified");
});

test("not yet is blocked, and a judge's not yet under a ship is refused", () => {
  assert.equal(standing(good, resultFile).status, "blocked");
  runRecord({ exit: 0 });
  writeFileSync(".pomeranian/judge-walk.md", "**Verdict:** not yet\n1. contrast");
  assert.match(unbacked(shipped(), resultFile).join(), /judge report .* says not yet/);
});

test("a journey the caller names must be the one the measure walked", () => {
  writeFileSync("journey.walk.mjs", "export default async () => {};");
  const sha = createHash("sha256").update(readFileSync("journey.walk.mjs")).digest("hex");
  runRecord({ exit: 0, steps: { file: "elsewhere.walk.mjs", sha256: "0" } });
  writeFileSync(".pomeranian/judge-walk.md", "Verdict: ship");
  assert.match(unbacked(shipped(), resultFile, "journey.walk.mjs").join(), /did not walk the journey/);
  runRecord({ exit: 0, steps: { file: "journey.walk.mjs", sha256: sha } });
  assert.deepEqual(unbacked(shipped(), resultFile, "journey.walk.mjs"), []);
  assert.match(unbacked(shipped(), resultFile, "missing.walk.mjs").join(), /cannot be read/);
});

test("an evaluation stops when judged and skips the tools that only make", () => {
  const evaluation = { ...good, mode: "evaluate", verdict: "not yet", blockers: ["J-1: the thread gets 91 px"], stopped_by: "evaluated" };
  assert.deepEqual(
    contradictions(evaluation).filter((p) => /stopped|evaluat/.test(p)),
    [],
  );
  assert.match(contradictions({ ...evaluation, stopped_by: "round limit" }).join(), /stopped by "evaluated"/);
  assert.match(contradictions({ ...good, stopped_by: "evaluated" }).join(), /needs result.mode "evaluate"/);
  const skip = { tool: "animate", part: "motion", ran: false, skipped_why: "evaluating: it makes motion, it has no critic" };
  assert.deepEqual(toolProblems({ ...evaluation, tools: [skip] }), []);
  assert.match(toolProblems({ ...good, tools: [skip] }).join(), /only when result.mode is evaluate/);
  assert.equal(standing({ ...evaluation, verdict: "ship", blockers: [] }, "x.json").status, "evaluated");
});

test("a public page's measure must be the scroll sweep (--page); a screen's need not", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pomeranian-sweep-"));
  const record = (page) =>
    writeFileSync(
      path.join(dir, "measure-last.json"),
      JSON.stringify({ how: JSON.stringify([[1280], false, false, null, null, page, false]) }),
    );
  const result = { receipts: { measure: "measure-last.json" } };
  const file = path.join(dir, "result.json");
  record(false);
  assert.match(sweepProblems(result, { surface: "public page" }, file).join(), /--page/);
  assert.deepEqual(sweepProblems(result, { surface: "visited" }, file), []);
  record(true);
  assert.deepEqual(sweepProblems(result, { surface: "public page" }, file), []);
});

test("with a brief, a result says what it walked out of how much, and names the rest", () => {
  const routing = { tools: [] };
  assert.deepEqual(coverageProblems({ coverage: { walked: 4, of: 4 } }, routing), []);
  assert.match(coverageProblems({}, routing)[0], /result\.coverage is missing/);
  assert.match(
    coverageProblems({ coverage: { walked: 1, of: 11 } }, routing)[0],
    /1 of 11 were walked, and not_verified does not name the rest/,
  );
  assert.deepEqual(coverageProblems({ coverage: { walked: 1, of: 11 }, not_verified: ["ten applications not walked"] }, routing), []);
  assert.deepEqual(coverageProblems({}, null), []);
  assert.deepEqual(coverageProblems({ effort: "quick" }, routing, "Effort: quick"), []);
  assert.match(coverageProblems({ effort: "quick" }, routing, "a brief that names no effort")[0], /coverage is missing/);
});

test("a checkpoint is a valid stop only when it says what is left", () => {
  const base = { verdict: "not yet", stopped_by: "checkpoint", measure_exit: 0 };
  assert.deepEqual(contradictions({ ...base, coverage: { walked: 3, of: 17 } }), []);
  assert.match(contradictions({ ...base, coverage: { walked: 3, of: 3 } })[0], /checkpoint/);
});

test("a tool outside the look's core is never a condition of the result; a core tool is", () => {
  const routing = (part) => ({ tools: [{ tool: "numberflow", label: "figures", part, why: "a figure changes", installed: true }] });
  const skipped = (skipped_why, effort) => ({ effort, tools: [{ tool: "numberflow", part: "figures", ran: false, skipped_why }] });
  assert.deepEqual(toolProblems({ tools: [] }, routing("figures"), "brief"), []);
  assert.deepEqual(toolProblems(skipped("built by hand"), routing("figures"), "brief"), []);
  assert.deepEqual(toolProblems({ tools: [] }, routing("figures"), "Effort: thorough"), []);
  assert.deepEqual(toolProblems(skipped("built by hand", "thorough"), routing("figures"), "brief"), []);
  assert.match(toolProblems({ tools: [] }, routing("critique"), "brief")[0], /routed tool numberflow not run/);
  assert.match(toolProblems({ tools: [] }, routing("asked"), "brief")[0], /routed tool numberflow not run/);
  assert.match(toolProblems(skipped("not needed: the page looks fine as it is"), routing("critique"), "brief")[0], /not accepted/);
});

test("a core tool's commands outside the review need no line; the review's own are run or skipped for an accepted reason", () => {
  const routing = {
    tools: [
      { tool: "impeccable", label: "Impeccable", part: "directions", why: "the look", installed: true, commands: ["harden", "polish"] },
    ],
  };
  const ran = (extra) => ({ tools: [{ tool: "impeccable", part: "directions", ran: true, receipt: "x", ...extra }] });
  assert.deepEqual(toolProblems(ran({ commands: ["polish"] }), routing, "brief"), []);
  assert.deepEqual(toolProblems(ran({ commands: ["polish"], skipped_commands: { harden: "no long content" } }), routing, "brief"), []);
  const found = toolProblems(ran({ commands: [] }), routing, "brief");
  assert.equal(found.length, 1);
  assert.match(found[0], /command polish not run \(routed: /);
  assert.match(
    toolProblems(ran({ skipped_commands: { polish: "no time" } }), routing, "brief")[0],
    /command polish not run \(.*not accepted/,
  );
  assert.deepEqual(toolProblems(ran({ skipped_commands: { polish: "needs a person" } }), routing, "brief"), []);
});

test("on a public page the direction tool must have dealt: its critic alone is not a run", () => {
  const card = {
    commands: [
      { name: "draw", stage: "direction", practice: "deals the direction" },
      { name: "critique", stage: "review" },
    ],
  };
  const row = {
    tool: "design-taste-frontend",
    label: "Taste",
    part: "directions",
    installed: true,
    why: "a new public page",
    commands: ["draw", "critique"],
    card,
  };
  const entry = { tool: "design-taste-frontend", part: "directions", why: "x", ran: true, receipt: "r.md", commands: ["critique"] };
  const page = { surface: "public page", tools: [row] };
  assert.match(toolProblems({ tools: [entry] }, page, "brief").join(), /command draw not run \(routed: deals the direction\)/);
  assert.deepEqual(toolProblems({ tools: [{ ...entry, commands: ["draw", "critique"] }] }, page, "brief"), []);
  // The brief can name the look as final, in its own words; an app screen is not held to a deal.
  const skip = { ...entry, skipped_commands: { draw: "brief: the look is final and approved" } };
  assert.deepEqual(toolProblems({ tools: [skip] }, page, "Reference: DESIGN.md, the look is final and approved"), []);
  assert.deepEqual(toolProblems({ tools: [entry] }, { ...page, surface: "app screen" }, "brief"), []);
});

test("a word for less in the request never drops a tool that makes or judges the look", () => {
  const row = { tool: "design-taste-frontend", label: "Taste", part: "directions", installed: true, why: "a new public page" };
  const brief =
    "- **Asked:** build it, keep it lean please today\n- **Means:** installs allowed; no image generator is connected\n- **Reference:** none";
  const skip = (why) =>
    toolProblems(
      { tools: [{ tool: "design-taste-frontend", part: "directions", why: "x", ran: false, skipped_why: why }] },
      { surface: "public page", tools: [row] },
      brief,
    );
  assert.match(skip("brief: keep it lean please today").join(), /not in the brief's Means or Reference line/);
  assert.deepEqual(skip("brief: no image generator is connected"), []);
});

test("a result named by a relative path belongs to the folder holding its .pomeranian", async () => {
  const { projectOf } = await import("../measure/evidence.mjs");
  assert.equal(projectOf(".pomeranian/result.json"), process.cwd());
  assert.equal(projectOf("/p/shop/.pomeranian/result.json"), "/p/shop");
});
