// A steps file only grows: the names walked are kept, and one gone missing is warned.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, test } from "node:test";
import { keepStepsCumulative } from "../measure/steps.mjs";

const home = process.cwd();
let folder;
beforeEach(() => {
  process.chdir(home);
  folder = realpathSync(mkdtempSync(path.join(tmpdir(), "pomeranian-history-")));
  process.chdir(folder);
});

const report = () => ({ widths: [{ width: 1280, states: { "as loaded": { fail: {}, warn: {}, info: {} } } }] });
const walked = (checks, assertions = []) => ({ 1280: { checks: new Set(checks), assertions: new Set(assertions) } });
const GONE = "steps an earlier run had are gone (steps files are cumulative)";
const history = () => JSON.parse(readFileSync(path.join(folder, ".pomeranian", "steps-history.json"), "utf8"));

test("the first run records what it walked, under the steps file's path from the folder", () => {
  const run = report();
  keepStepsCumulative(run, path.join(folder, "design", "app.walk.mjs"), walked(["home", "open"], ["saved"]));
  assert.deepEqual(run.widths[0].states["as loaded"].warn, {});
  assert.deepEqual(history()["design/app.walk.mjs"]["1280"], { checks: ["home", "open"], assertions: ["saved"] });
});

test("a name walked before and missing now is warned, and is not forgotten", () => {
  const file = path.join(folder, "app.walk.mjs");
  keepStepsCumulative(report(), file, walked(["home", "open"], ["saved"]));
  const run = report();
  keepStepsCumulative(run, file, walked(["home", "new"]));
  assert.deepEqual(run.widths[0].states["as loaded"].warn[GONE], ['check "open"', 'assert "saved"']);
  assert.deepEqual(history()["app.walk.mjs"]["1280"].checks, ["home", "open", "new"]);
});

test("a width that walked nothing this time is left as it was", () => {
  const file = path.join(folder, "app.walk.mjs");
  keepStepsCumulative(report(), file, walked(["home"]));
  const run = report();
  keepStepsCumulative(run, file, {});
  assert.deepEqual(run.widths[0].states["as loaded"].warn, {});
  assert.deepEqual(history()["app.walk.mjs"]["1280"].checks, ["home"]);
});

test("a history that cannot be read is warned and started afresh", () => {
  mkdirSync(path.join(folder, ".pomeranian"));
  writeFileSync(path.join(folder, ".pomeranian", "steps-history.json"), "{ not json");
  const run = report();
  keepStepsCumulative(run, path.join(folder, "app.walk.mjs"), walked(["home"]));
  assert.ok(run.widths[0].states["as loaded"].warn["the steps history could not be read, so it was started afresh"]);
  assert.deepEqual(history()["app.walk.mjs"]["1280"].checks, ["home"]);
});

test("a project reached through a link keeps one history, under the same key", () => {
  writeFileSync(path.join(folder, "app.walk.mjs"), "");
  keepStepsCumulative(report(), path.join(folder, "app.walk.mjs"), walked(["home", "open"]));
  const link = path.join(realpathSync(mkdtempSync(path.join(tmpdir(), "pomeranian-link-"))), "project");
  symlinkSync(folder, link);
  process.chdir(link);
  const run = report();
  keepStepsCumulative(run, path.join(link, "app.walk.mjs"), walked(["home"]));
  assert.deepEqual(run.widths[0].states["as loaded"].warn[GONE], ['check "open"']);
  assert.deepEqual(Object.keys(history()), ["app.walk.mjs"]);
});

test("a walk budget raised after an earlier run is warned, and the tightest is kept", () => {
  const file = path.join(folder, "app.walk.mjs");
  const withBudget = (presses) => ({ 1280: { checks: new Set(["reply"]), assertions: new Set(), budgets: { reply: { presses } } } });
  keepStepsCumulative(report(), file, withBudget(6));
  const raised = report();
  keepStepsCumulative(raised, file, withBudget(9));
  const warned = Object.entries(raised.widths[0].states["as loaded"].warn).find(([law]) => law.startsWith("a walk budget is looser"));
  assert.deepEqual(warned[1], ['check "reply": presses 6, now 9']);
  const tighter = report();
  keepStepsCumulative(tighter, file, withBudget(4));
  assert.deepEqual(tighter.widths[0].states["as loaded"].warn, {});
  assert.deepEqual(history()["app.walk.mjs"]["1280"].budgets, { reply: { presses: 4 } });
});
