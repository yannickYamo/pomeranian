// The hand-over of an improved product: written from the files, with what was not done said.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { handover, projectOf, steps } from "../improve.mjs";

const found = (fail = {}, warn = {}) => ({ fail, warn, info: {} });
const report = (fail, warn) => ({
  at: "t",
  report: { url: "http://x/", widths: [{ width: 1280, states: { "as loaded": found(fail, warn) } }] },
});

function project({ judge, decisions, walk } = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), "improve-"));
  for (const dir of ["before", "after"]) mkdirSync(path.join(root, ".pomeranian", dir), { recursive: true });
  writeFileSync(path.join(root, "index.html"), "<p>page</p>");
  writeFileSync(
    path.join(root, ".pomeranian", "before", "report.json"),
    JSON.stringify(report({ "text cut": ["a"], contrast: ["b"] }, { small: ["c"] })),
  );
  writeFileSync(path.join(root, ".pomeranian", "after", "report.json"), JSON.stringify(report({}, {})));
  if (judge) writeFileSync(path.join(root, ".pomeranian", "judge-walk.md"), judge);
  if (decisions) writeFileSync(path.join(root, ".pomeranian", "decisions.md"), "who: the desk");
  if (walk) writeFileSync(path.join(root, ".pomeranian", "walk.mjs"), "export default async () => {}");
  return root;
}

test("a finished run hands over the two measures and the reader's verdict, with nothing left open", () => {
  const root = project({ judge: "Verdict: ship\nNo blockers.", decisions: true, walk: true });
  // The page was last changed before the reader read it.
  utimesSync(path.join(root, "index.html"), new Date(Date.now() - 60000), new Date(Date.now() - 60000));
  const text = handover(root, new Date("2026-01-02T03:04:00Z"));
  assert.match(text, /^# Hand-over, 2026-01-02 03:04 UTC/);
  assert.match(text, /- failing checks: 2 → 0\n- warnings: 1 → 0/);
  assert.match(text, /The reader: ship \(\.pomeranian\/judge-walk\.md\)/);
  assert.match(text, /Nothing was left unverified\.$/);
});

test("what was not done is said: no walk, no reader, no decisions, or a change after the verdict", () => {
  const bare = handover(project());
  for (const line of [/no walk was written/, /no independent reader read it/, /no decisions were written/]) assert.match(bare, line);
  assert.match(bare, /The reader: none/);
  const root = project({ judge: "Verdict: not yet\n", decisions: true, walk: true });
  utimesSync(path.join(root, "index.html"), new Date(Date.now() + 60000), new Date(Date.now() + 60000));
  const late = handover(root);
  assert.match(late, /The reader: not yet/);
  assert.match(late, /the product changed after the reader's answer/);
});

test("the steps name this project's own commands, and an address belongs to the folder it is typed in", () => {
  assert.match(steps("/p/shop"), /measure\.mjs \/p\/shop --steps \.pomeranian\/walk\.mjs/);
  assert.match(steps("/p/shop"), /improve\.mjs \/p\/shop --done/);
  assert.equal(projectOf("http://127.0.0.1:3000/"), process.cwd());
});
