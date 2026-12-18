// What a session did with its design lead, read from records shaped like each run that went wrong.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { callsOf, changesProduct, commissionLine, commissionOf, kindOf, sessionCalls } from "../measure/commission.mjs";

let clock = 0;
const call = (name, input) =>
  JSON.stringify({
    timestamp: `2026-01-01T00:00:${String(clock++).padStart(2, "0")}Z`,
    message: { content: [{ type: "tool_use", id: `t${clock}`, name, input }] },
  });
const skill = (args, name = "impeccable") => call("Skill", { skill: name, ...(args === undefined ? {} : { args }) });
const edit = (file = "/p/index.html") => call("Edit", { file_path: file, old_string: "a", new_string: "b" });
const of = (...lines) => commissionOf(callsOf(lines));

test("each kind of call to a design lead is told apart from its words", () => {
  assert.equal(kindOf("shape — the front desk (see decisions). Give a direction only, no code."), "planning");
  assert.equal(kindOf("critique the two as-loaded pictures"), "critique");
  assert.equal(kindOf("app run critique only (references/app-screens.md) on the board"), "critique");
  assert.equal(kindOf("polish the finished screen"), "refinement");
  assert.equal(kindOf("typeset"), "refinement");
  assert.equal(kindOf("Improve the front-desk screen (index.html)"), "commission");
  assert.equal(kindOf(undefined), "commission");
});

test("a builder who never called a lead, and one whose lead only critiqued, are both said", () => {
  assert.equal(of(skill(undefined, "pomeranian:pomeranian"), edit(), skill("critique the pictures")).kind, "critique");
  assert.equal(of(edit(), edit()).kind, "none");
  assert.match(commissionLine(of(edit())).line, /no design lead was commissioned/);
});

test("a lead asked only to plan, then refined after the build, is not a commission", () => {
  const found = of(skill("shape a direction for the desk"), edit(), skill("layout"), skill("typeset"), skill("polish"), edit());
  assert.equal(found.kind, "planning");
  assert.equal(commissionLine(found).gap, true);
});

test("a lead given the whole assignment before the build counts; one called after the last change does not", () => {
  const good = of(
    call("Write", { file_path: "/p/.pomeranian/decisions.md", content: "x" }),
    skill("Redesign /p for the people in PRODUCT.md."),
    edit(),
  );
  assert.deepEqual([good.kind, good.lead, good.shaped], ["commission", "impeccable", true]);
  assert.equal(commissionLine(good).gap, false);
  const late = of(edit(), edit(), skill("Redesign /p for the people in PRODUCT.md."));
  assert.deepEqual([late.kind, late.shaped], ["commission", false]);
  assert.match(commissionLine(late).line, /shaped nothing/);
});

test("Taste is a lead as Impeccable is; a tool that is not a lead is never one", () => {
  assert.equal(of(skill("Redesign the page", "design-taste-frontend"), edit()).lead, "design-taste-frontend");
  assert.equal(of(skill("Redesign the page", "make-interfaces-feel-better"), edit()).kind, "none");
});

test("a product change is a front-end file written, by a tool or the shell, relative paths included", () => {
  assert.equal(changesProduct("Edit", { file_path: "/p/styles.css" }), true);
  assert.equal(changesProduct("Write", { file_path: "/p/.pomeranian/decisions.md" }), false);
  assert.equal(changesProduct("Write", { file_path: "/p/PRODUCT.md" }), false);
  assert.equal(changesProduct("Bash", { command: "sed -i 's/a/b/' index.html" }), true);
  assert.equal(changesProduct("Bash", { command: "cat > app.js <<'X'\nX" }), true);
  assert.equal(changesProduct("Bash", { command: "ls -la && node improve.mjs ." }), false);
});

test("a commission made inside an agent the session started is read with the session", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "record-"));
  const main = path.join(dir, "s1.jsonl");
  writeFileSync(main, [call("Agent", { prompt: "build it" }), edit()].join("\n"));
  mkdirSync(path.join(dir, "s1", "subagents"), { recursive: true });
  clock = 0;
  writeFileSync(path.join(dir, "s1", "subagents", "agent-a.jsonl"), skill("Redesign /p for the people in PRODUCT.md."));
  const found = commissionOf(sessionCalls(main));
  assert.equal(found.kind, "commission");
  assert.equal(found.calls[0].side, "agent");
  assert.equal(sessionCalls(path.join(dir, "missing.jsonl")), null);
});
