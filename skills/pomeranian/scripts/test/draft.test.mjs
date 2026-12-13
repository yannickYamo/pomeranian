// The result drafted from what the scripts hold: the agent writes only what it alone knows.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { draftResult, writeDraft } from "../measure/draft.mjs";
import { problems, schema } from "../measure/result-rules.mjs";

const routing = {
  tools: [
    {
      tool: "impeccable",
      label: "Impeccable",
      part: "directions",
      why: "the look; and more",
      installed: true,
      commands: ["shape", "polish"],
    },
    { tool: "emil-design-eng", label: "Emil", part: "polish", why: "every finish", installed: false },
    { tool: "make-interfaces-feel-better", label: "MIFB", part: "polish", why: "every finish", installed: true },
    { tool: "accessibility", label: "accessibility", part: "accessibility", why: "always", installed: true },
  ],
};
const record = { url: "http://127.0.0.1:5173/", exit: 0 };

test("a draft holds the measure, the receipts and each required tool; it claims only tools the session loaded", () => {
  const result = draftResult({
    record,
    routing,
    briefText: "- **Effort:** thorough",
    receipts: {
      measure: ".pomeranian/measure-last.json",
      judges: [{ file: ".pomeranian/judge-walk.md", verdict: "ship" }],
      review: "r.jsonl",
    },
    loaded: new Set(["impeccable", "impeccable polish", "accessibility"]),
    elapsed: 60_000,
  });
  assert.deepEqual(problems(result, schema), []);
  assert.deepEqual([result.verdict, result.stopped_by, result.measure_exit, result.self_reviewed], ["ship", "ship", 0, false]);
  assert.equal(result.address, record.url);
  assert.equal(result.effort, "thorough");
  assert.deepEqual(result.receipts, { measure: ".pomeranian/measure-last.json", judges: [".pomeranian/judge-walk.md"], review: "r.jsonl" });
  assert.deepEqual(
    result.tools.map((t) => [t.tool, t.ran, t.skipped_why, t.commands]),
    [
      ["impeccable", true, undefined, ["polish"]],
      ["emil-design-eng", false, "not installed", undefined],
      // Installed and never loaded: not claimed, and the reason is the agent's to give.
      ["make-interfaces-feel-better", false, "", undefined],
    ],
  );
  assert.equal(result.coverage, undefined);
  // A tool the session saw run names the gate's record of it as its receipt.
  assert.equal(result.tools[0].receipt, ".pomeranian/tool-use.json");
});

test("a tool written as not run before it was used is set again from what the gate saw since", () => {
  const first = draftResult({ record, routing, loaded: new Set() });
  const skipped = first.tools.map((t) => (t.tool === "impeccable" ? { ...t, skipped_why: "brief: not needed here at all" } : t));
  const again = draftResult({
    record,
    routing,
    previous: { ...first, tools: skipped },
    loaded: new Set(["impeccable", "impeccable polish"]),
  });
  const entry = again.tools.find((t) => t.tool === "impeccable");
  assert.deepEqual(
    [entry.ran, entry.skipped_why, entry.commands, entry.receipt],
    [true, undefined, ["polish"], ".pomeranian/tool-use.json"],
  );
});

test("coverage is drafted from the measure: the states of one width, all walked; what the agent wrote stands", () => {
  const measured = { ...record, states: 27, widths: [390, 768, 1280] };
  assert.deepEqual(draftResult({ record: measured }).coverage, { walked: 9, of: 9 });
  assert.deepEqual(draftResult({ record: measured, previous: { coverage: { walked: 4, of: 9 } } }).coverage, { walked: 4, of: 9 });
});

test("with no judge the draft says not yet and self-reviewed; with no measure, not measured", () => {
  const result = draftResult({ routing: { tools: [] } });
  assert.deepEqual([result.verdict, result.stopped_by, result.measure_exit, result.self_reviewed], ["not yet", "round limit", null, true]);
  assert.equal(draftResult({ record, receipts: { judges: [{ file: "j.md", verdict: "not yet" }] } }).verdict, "not yet");
});

test("what the agent already wrote is kept, and the facts are set again from the scripts", () => {
  const previous = {
    verdict: "not yet",
    blockers: ["J-5: reminds, with no reminder"],
    measure_exit: 0,
    coverage: { walked: 3, of: 4 },
    tools: [{ tool: "Impeccable", part: "directions", why: "w", ran: true, receipt: "impeccable.md" }],
  };
  const result = draftResult({ previous, record: { ...record, exit: 1 }, routing, loaded: new Set(["impeccable"]) });
  assert.deepEqual(result.blockers, previous.blockers);
  assert.deepEqual(result.coverage, previous.coverage);
  assert.equal(result.measure_exit, 1);
  assert.equal(result.tools[0].receipt, "impeccable.md");
  assert.equal(result.tools.filter((t) => /impeccable/i.test(t.tool)).length, 1);
});

test("a result that does not parse is set aside, never written over", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "draft-"));
  const dir = path.join(root, ".pomeranian");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "BRIEF.md"), "- **Asked:** a page\n");
  const file = path.join(dir, "result.json");
  writeFileSync(file, '{"blockers": ["mine"],}');
  assert.match(writeDraft(file, path.join(dir, "BRIEF.md")), /^.*was not readable JSON: it is kept as .*result\.json\.unreadable/);
  assert.equal(readFileSync(`${file}.unreadable`, "utf8"), '{"blockers": ["mine"],}');
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).blockers, []);
});

test("the draft is written from the project's own files", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "draft-"));
  const dir = path.join(root, ".pomeranian");
  mkdirSync(path.join(dir, "runs"), { recursive: true });
  writeFileSync(path.join(dir, "BRIEF.md"), "- **Asked:** a page\n- **Register:** worked in all day\n- **Screens:** one page\n");
  writeFileSync(path.join(dir, "measure-last.json"), JSON.stringify({ url: "http://127.0.0.1:1/", exit: 0 }));
  writeFileSync(path.join(dir, "judge-walk.md"), "Verdict: ship\n");
  writeFileSync(path.join(dir, "runs", "r1.jsonl"), "");
  writeFileSync(
    path.join(dir, "tool-use.json"),
    JSON.stringify({
      agents: [
        { read: ["impeccable"], parts: [] },
        { read: [], parts: [] },
      ],
    }),
  );
  const file = path.join(dir, "result.json");
  assert.match(
    writeDraft(file, path.join(dir, "BRIEF.md")),
    /^drafted .*what you wrote is kept\. Yours, in these shapes: blockers.*decided: \[\{"what", "undo"\}\]/,
  );
  const result = JSON.parse(readFileSync(file, "utf8"));
  assert.deepEqual(result.receipts, {
    measure: ".pomeranian/measure-last.json",
    judges: [".pomeranian/judge-walk.md"],
    review: ".pomeranian/runs/r1.jsonl",
    brief: ".pomeranian/BRIEF.md",
  });
  assert.equal(result.verdict, "ship");
  assert.equal(result.cost.agents_started, 1);
  assert.deepEqual(problems(result, schema), []);
});
