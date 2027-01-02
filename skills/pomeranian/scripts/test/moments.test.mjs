// The brief's moments (measure/moments.mjs) and the evidence that a maker's work reached the
// product at one of them (measure/evidence.mjs).
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { evidenceProblems } from "../measure/evidence.mjs";
import { momentsServed, readMoments, withMoments } from "../measure/moments.mjs";
import { route } from "../measure/routing.mjs";

const LINE = "opens → oriented; saves the run → confident (pending, success, failure); streak fills → proud (peak)";

test("a Moments line reads as moments with their feelings, states and the peak", () => {
  const [opens, saves, streak] = readMoments(LINE);
  assert.deepEqual(opens, { name: "opens", feeling: "oriented", states: [], peak: false });
  assert.deepEqual(saves.states, ["pending", "success", "failure"]);
  assert.equal(streak.peak, true);
  assert.deepEqual(readMoments(""), []);
});

test("a semicolon inside a moment's brackets does not start another moment", () => {
  const moments = readMoments("gives name → forgiven (failure: said at its field; nothing entered is lost); booked → sure (success; peak)");
  assert.deepEqual(
    moments.map((m) => m.name),
    ["gives name", "booked"],
  );
  assert.deepEqual(moments[1], { name: "booked", feeling: "sure", states: ["success"], peak: true });
});

test("needs imply states the brief does not name, and the peak is the delight when no line names one", () => {
  const context = withMoments({ widget: true }, "streak fills → proud (peak)");
  assert.equal(context.empty && context.loading, true);
  assert.equal(context.pending, false);
  assert.equal(context.delight, "streak fills");
  assert.deepEqual(momentsServed(["delight"], context.moments), ["streak fills"]);
});

test("routing names the moments a tool serves and keeps a fine-pointer section behind its capability", () => {
  const brief = `- **Register:** visited\n- **Needs:** motion, forms\n- **Moments:** ${LINE}\n`;
  const row = route(brief).tools.find((t) => t.tool === "transitions-dev");
  assert.deepEqual(row.moments, ["saves the run", "streak fills"]);
  assert.ok(row.sections.includes("loading") && row.sections.includes("form feedback"));
  assert.ok(row.sections.includes("press feedback") && row.sections.includes("pointer decoration (fine pointer only)"));
});

// A project with a built component and a measured steps file, and a ledger whose maker points at them.
function project() {
  const root = mkdtempSync(path.join(tmpdir(), "pomeranian-evidence-"));
  mkdirSync(path.join(root, ".pomeranian"));
  mkdirSync(path.join(root, "src"));
  writeFileSync(path.join(root, "src", "Streak.jsx"), '<div className="streak-fill" />');
  // The steps file names a check the browser never reached; only the record's walked checks count.
  writeFileSync(path.join(root, "run.walk.mjs"), 'await check("streak filled"); // await check("never walked");');
  const walked = { "streak filled": { ran: [390, 1280], failed: [] }, "save failed": { ran: [390], failed: [390] } };
  writeFileSync(path.join(root, ".pomeranian", "measure-last.json"), JSON.stringify({ steps: { file: "run.walk.mjs" }, walked }));
  return path.join(root, ".pomeranian", "result.json");
}
const ledger = (fields) => ({
  receipts: { measure: ".pomeranian/measure-last.json" },
  tools: [
    {
      tool: "numberflow",
      ran: true,
      moment: "streak fills",
      where: { file: "src/Streak.jsx", selector: "streak-fill" },
      checked_by: "streak filled",
      ...fields,
    },
  ],
});

test("a maker's evidence holds when its moment, its place in the code and its walked check are all real", () => {
  const file = project();
  const moments = readMoments(LINE);
  assert.deepEqual(evidenceProblems(ledger({}), moments, file), []);
  assert.match(evidenceProblems(ledger({ moment: "celebrates" }), moments, file).join(), /not one of the brief's/);
  assert.match(
    evidenceProblems(ledger({ where: { file: "src/Streak.jsx", selector: "confetti" } }), moments, file).join(),
    /does not contain "confetti"/,
  );
  assert.match(evidenceProblems(ledger({ checked_by: "never walked" }), moments, file).join(), /not a check the last measure ran/);
  assert.match(evidenceProblems(ledger({ checked_by: "save failed" }), moments, file).join(), /failed at 390 px/);
  assert.deepEqual(evidenceProblems(ledger({ moment: undefined }), [], file), []);
});
