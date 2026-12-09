import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { commands, held, resultFile, skillsUsed } from "../run-gate.mjs";

let id = 0;
// One shell command and its output, as two transcript lines.
const ran = (command, output = "") => {
  const key = `t${++id}`;
  return [
    JSON.stringify({ message: { content: [{ type: "tool_use", id: key, name: "Bash", input: { command } }] } }),
    JSON.stringify({ message: { content: [{ type: "tool_result", tool_use_id: key, content: [{ type: "text", text: output }] }] } }),
  ];
};
const route = ran("node scripts/route.mjs BRIEF.md");
const measure = ran("node scripts/measure.mjs http://127.0.0.1:5173 --steps app.walk.mjs");
const check = (output) => ran("node scripts/result-check.mjs .pomeranian/result.json --brief BRIEF.md", output);

test("a run that routed and measured is held until its result checks valid with the brief", () => {
  assert.match(held(commands([...route, ...measure])), /routed or wrote BRIEF.md and measured its build/);
  assert.match(
    held(commands([...route, ...measure, ...check("result: 2 problem(s)\n  routed tool animate not run")])),
    /routed tool animate not run/,
  );
  assert.equal(held(commands([...route, ...measure, ...check("result: valid, unverified; tools 9/9 ran")])), null);
});

test("a check before the last measure, or without the brief, does not count", () => {
  assert.ok(held(commands([...route, ...measure, ...check("result: valid, verified"), ...measure])));
  assert.ok(held(commands([...route, ...measure, ...ran("node scripts/result-check.mjs r.json", "result: valid, verified")])));
});

test("listing effects, routing without a build, or no routing at all is never held", () => {
  assert.equal(held(commands([...ran("node scripts/route.mjs --effects motion"), ...measure])), null);
  assert.equal(held(commands(route)), null);
  assert.equal(held(commands([...measure, "not json"])), null);
});

test("writing a brief starts a run as routing one does", () => {
  const wrote = JSON.stringify({
    message: { content: [{ type: "tool_use", id: "w", name: "Write", input: { file_path: "/p/.pomeranian/brief.md" } }] },
  });
  assert.match(held(commands([wrote, ...measure])), /wrote \/p\/.pomeranian\/brief.md/);
  assert.equal(held(commands([wrote, ...measure, ...check("result: valid, provisional")])), null);
  const judge = JSON.stringify({
    message: { content: [{ type: "tool_use", id: "j", name: "Write", input: { file_path: "/p/.pomeranian/judge-walk.md" } }] },
  });
  assert.equal(held(commands([judge, ...measure])), null);
});

test("a valid result is held while a skill it says ran was never loaded", () => {
  const used = skillsUsed([
    JSON.stringify({ message: { content: [{ type: "tool_use", id: "s", name: "Skill", input: { skill: "impeccable" } }] } }),
    JSON.stringify({
      message: { content: [{ type: "tool_use", id: "r", name: "Read", input: { file_path: "/h/.claude/skills/animate/SKILL.md" } }] },
    }),
  ]);
  assert.deepEqual([...used], ["impeccable", "animate"]);
  const runs = commands([...route, ...measure, ...check("result: valid, provisional")]);
  assert.match(
    held(runs, used, () => [
      { skill: "impeccable", why: "the ledger" },
      { skill: "design-taste-frontend", why: "the ledger" },
    ]),
    /- design-taste-frontend \(the ledger\)/,
  );
  assert.equal(
    held(runs, used, () => [
      { skill: "impeccable", why: "the ledger" },
      { skill: "animate", why: "the ledger" },
    ]),
    null,
  );
});

test("the result a check read is found from the folder the command entered, its variables expanded", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "gate-"));
  mkdirSync(path.join(dir, ".pomeranian"));
  writeFileSync(path.join(dir, ".pomeranian/result.json"), "{}");
  const cmd = `cd /elsewhere && P=${dir}; cd $P && node result-check.mjs .pomeranian/result.json --brief b.md`;
  assert.equal(resultFile(cmd, "/nowhere"), path.join(dir, ".pomeranian/result.json"));
  assert.equal(resultFile("node result-check.mjs .pomeranian/result.json", dir), path.join(dir, ".pomeranian/result.json"));
});
