// What result-check refuses: a shape the schema does not allow, fields that cannot be true
// together, and claims the receipts do not back.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { contradictions, problems, schema, unbacked } from "../measure/result-rules.mjs";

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
