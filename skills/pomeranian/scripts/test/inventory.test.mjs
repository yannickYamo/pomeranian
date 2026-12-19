// A redesign against its earlier inventory: what fails, what is warned, what is let through.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compareInventories } from "../measure/inventory.mjs";

const state = () => ({ fail: {}, warn: {}, info: {} });
const report = (widths = { 1280: ["as loaded"] }) => ({
  widths: Object.entries(widths).map(([width, names]) => ({
    width: Number(width),
    ready: true,
    states: Object.fromEntries(names.map((name) => [name, state()])),
  })),
});
const said = (figures = [], more = {}) => ({
  format: 2,
  figures,
  values: figures.map((text) => text.replace(/\s?(%|[^\d,.−+-].*)$/u, "").trim()),
  clocks: [],
  words: [],
  names: [],
  hooks: [],
  ...more,
});
const compare = (was, now, widths) => {
  const run = report(widths);
  compareInventories(run, { widths: { 1280: { "as loaded": was } } }, { 1280: { "as loaded": now } });
  return run.widths[0].states["as loaded"];
};
const FIGURES = "figures missing since the earlier inventory";

test("nothing missing says so", () => {
  const result = compare(said(["12 ms", "48"]), said(["48", "12 ms"]));
  assert.deepEqual(result.fail, {});
  assert.deepEqual(result.info["against the earlier inventory"], ["nothing went missing"]);
});

test("a figure that went missing fails, shown as it read with its unit", () => {
  const result = compare(said(["12 ms", "48 %"]), said(["48 %"]));
  assert.deepEqual(result.fail[FIGURES], ["12 ms"]);
});

test("one of three equal figures gone is still reported", () => {
  const result = compare(said(["7", "7", "7"]), said(["7", "7"]));
  assert.deepEqual(result.fail[FIGURES], ["7"]);
});

test("a figure whose unit changed is a warning, not a lost figure", () => {
  const result = compare(said(["12 ms"]), said(["12 s"]));
  assert.deepEqual(result.fail, {});
  assert.deepEqual(Object.values(result.warn), [["12 ms"]]);
});

test("a label merged into a longer one was kept; a label gone is warned once", () => {
  const kept = compare(said([], { words: ["peak"] }), said([], { words: ["peak 18:29"] }));
  assert.deepEqual(kept.warn, {});
  const gone = compare(said([], { words: ["overdue", "overdue"] }), said([], { words: ["late"] }));
  assert.deepEqual(Object.values(gone.warn), [["overdue"]]);
});

test("a control's name gone missing is warned", () => {
  const result = compare(said([], { names: ["Export", "Refresh"] }), said([], { names: ["Refresh"] }));
  assert.deepEqual(Object.values(result.warn), [["Export"]]);
});

test("a test hook gone from every state fails; one that moved to another state does not", () => {
  const before = { widths: { 1280: { "as loaded": said([], { hooks: ["total", "row"] }), open: said([], { hooks: ["close"] }) } } };
  const moved = report({ 1280: ["as loaded", "open"] });
  compareInventories(moved, before, { 1280: { "as loaded": said([], { hooks: ["total"] }), open: said([], { hooks: ["close", "row"] }) } });
  assert.deepEqual(moved.widths[0].states["as loaded"].fail, {});
  const lost = report({ 1280: ["as loaded", "open"] });
  compareInventories(lost, before, { 1280: { "as loaded": said([], { hooks: ["total"] }), open: said([], { hooks: ["close"] }) } });
  assert.deepEqual(lost.widths[0].states["as loaded"].fail["test hooks missing since the earlier inventory"], ["row"]);
});

test("an empty earlier inventory fails instead of passing by comparing nothing", () => {
  const run = report();
  compareInventories(run, { widths: { 1280: {} } }, { 1280: { "as loaded": said(["1"]) } });
  assert.ok(run.widths[0].states["as loaded"].fail["the earlier inventory is empty, so nothing was compared"]);
});

test("no state in common fails; a state or a width not measured now is warned", () => {
  const none = report({ 1280: ["as loaded"] });
  compareInventories(none, { widths: { 1280: { opened: said(["1"]) } } }, { 1280: { "as loaded": said(["1"]) } });
  const first = none.widths[0].states["as loaded"];
  assert.ok(first.fail["no state matched the earlier inventory, so nothing was compared"]);
  assert.deepEqual(first.warn["states in the earlier inventory that were not measured now"], ["opened"]);
  const narrow = report({ 1280: ["as loaded"] });
  compareInventories(
    narrow,
    { widths: { 1280: { "as loaded": said(["1"]) }, 390: { "as loaded": said(["1"]) } } },
    { 1280: { "as loaded": said(["1"]) } },
  );
  assert.deepEqual(narrow.widths[0].states["as loaded"].warn["widths in the earlier inventory that were not measured now"], ["390"]);
});

test("a width that was not ready is not compared", () => {
  const run = report({ 1280: ["as loaded"] });
  run.widths[0].ready = false;
  compareInventories(run, { widths: { 1280: { "as loaded": said(["12"]) } } }, { 1280: { "as loaded": said([]) } });
  assert.deepEqual(run.widths[0].states["as loaded"].fail, {});
});

const MOVED = "figures beside a different label since the earlier inventory: on the same data a figure keeps its label";
const OFF =
  "controls usable before and disabled now: disabled on purpose (loading, nothing left to take) is your call; an action the journey needs is not";
const HIDDEN =
  "controls hidden since the earlier inventory: hidden on purpose is your call (list it as decided); a step the journey needs is not";
const pairs = (list) => list.map(([label, value]) => [label, value]);

test("two readings exchanged on the same data fail, each named with what it was", () => {
  const was = said(["2.02 s", "4.48 s"], {
    pairs: pairs([
      ["first divergence", "2.02"],
      ["largest gap", "4.48"],
    ]),
  });
  const now = said(["4.48 s", "2.02 s"], {
    pairs: pairs([
      ["first divergence", "4.48"],
      ["largest gap", "2.02"],
    ]),
  });
  assert.deepEqual(compare(was, now).fail[MOVED], ["first divergence: was 2.02, now 4.48", "largest gap: was 4.48, now 2.02"]);
});

test("figures that only moved with their labels, or whose label was reworded, pass", () => {
  const was = said(["2.02 s", "4.48 s"], {
    pairs: pairs([
      ["first divergence", "2.02"],
      ["largest gap", "4.48"],
    ]),
  });
  const reordered = said(["4.48 s", "2.02 s"], {
    pairs: pairs([
      ["largest gap", "4.48"],
      ["first divergence", "2.02"],
    ]),
  });
  assert.equal(compare(was, reordered).fail[MOVED], undefined);
  const reworded = said(["2.02 s", "4.48 s"], {
    pairs: pairs([
      ["first difference", "2.02"],
      ["biggest gap", "4.48"],
    ]),
  });
  assert.equal(compare(was, reworded).fail[MOVED], undefined);
});

test("a figure gone fails once, as missing, not also as moved", () => {
  const was = said(["2.02 s", "4.48 s"], {
    pairs: pairs([
      ["first divergence", "2.02"],
      ["largest gap", "4.48"],
    ]),
  });
  const now = said(["4.48 s"], { pairs: pairs([["first divergence", "4.48"]]) });
  const result = compare(was, now);
  assert.deepEqual(result.fail[FIGURES], ["2.02 s"]);
  assert.equal(result.fail[MOVED], undefined);
});

test("a control disabled or hidden since is warned by name; one disabled before, or an earlier inventory without state, is not", () => {
  const was = said([], { names: ["Replay", "Reset", "Export"], off: ["Export"] });
  const now = said([], { names: ["Replay", "Export"], off: ["Replay", "Export"], unseen: ["Reset"] });
  const result = compare(was, now);
  assert.deepEqual(result.warn[OFF], ["Replay"]);
  assert.deepEqual(result.warn[HIDDEN], ["Reset"]);
  assert.equal(result.warn["controls whose names changed or went missing since the earlier inventory"], undefined);
  const old = compare(said([], { names: ["Replay"] }), said([], { names: ["Replay"] }));
  assert.deepEqual(old.warn, {});
});

test("a figure added beside a label, or a value-first list resorted, is no swap", () => {
  const was = said(["4.2"], { pairs: pairs([["revenue", "4.2"]]) });
  const now = said(["4.2", "+12 %"], {
    pairs: pairs([
      ["revenue", "4.2"],
      ["revenue", "+12"],
    ]),
  });
  assert.equal(compare(was, now).fail[MOVED], undefined);
});

test("an inventory recorded by an earlier version is compared on figures, hooks and names only", () => {
  const was = { ...said(["4.2kg"], { words: ["total42"], names: ["Send"] }), format: undefined };
  const now = said(["4.2 kg"], { words: ["total 42"], names: ["Send"], off: ["Send"] });
  const result = compare(was, now);
  assert.deepEqual(result.warn, {});
  assert.match(result.info["against the earlier inventory"].join(" "), /earlier version/);
});
