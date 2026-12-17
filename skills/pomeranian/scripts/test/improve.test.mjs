// The hand-over of an improved product: written from the files, with what was not done said.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { directionBy, handover, improving, projectOf, readerBrief, seal, sealState, steps } from "../improve.mjs";

const found = (fail = {}, warn = {}) => ({ fail, warn, info: {} });
const report = (fail, warn) => ({
  at: "t",
  report: { url: "http://x/", widths: [{ width: 1280, states: { "as loaded": found(fail, warn) } }] },
});

function project({ judge, decisions, walk, direction } = {}) {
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
  if (direction) {
    const file = path.join(root, ".pomeranian", "direction.md");
    writeFileSync(file, "Direction by: impeccable\nThe poolside timetable board.");
    // Written before the build: older than the page and than the baseline.
    utimesSync(file, new Date(Date.now() - 120000), new Date(Date.now() - 120000));
  }
  if (judge && direction) seal(root);
  return root;
}

test("a finished run hands over the two measures and the reader's verdict, with nothing left open", () => {
  const root = project({ judge: "Verdict: ship\nNo blockers.", decisions: true, walk: true, direction: true });
  // The page was last changed before the reader read it.
  utimesSync(path.join(root, "index.html"), new Date(Date.now() - 60000), new Date(Date.now() - 60000));
  const text = handover(root, new Date("2026-01-02T03:04:00Z"));
  assert.match(text, /^# Hand-over, 2026-01-02 03:04 UTC/);
  assert.match(text, /- failing checks: 2 → 0\n- warnings: 1 → 0/);
  assert.match(text, /The reader: ship \(\.pomeranian\/judge-walk\.md, sealed\)/);
  assert.match(text, /The direction: by impeccable/);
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
  // A note written after the verdict is not a change to the product.
  const noted = project({ judge: "Verdict: ship\n", decisions: true, walk: true, direction: true });
  utimesSync(path.join(noted, "index.html"), new Date(Date.now() - 60000), new Date(Date.now() - 60000));
  writeFileSync(path.join(noted, "DESIGN.md"), "# Patterns");
  utimesSync(path.join(noted, "DESIGN.md"), new Date(Date.now() + 60000), new Date(Date.now() + 60000));
  assert.match(handover(noted), /Nothing was left unverified\.$/);
});

test("a final page that was not measured is said so, and an old report does not stand in for it", () => {
  const text = handover(project({ judge: "Verdict: ship\n", decisions: true, walk: true }), new Date(), false);
  assert.match(text, /The final page was NOT measured:/);
  assert.match(text, /- failing checks: 2 → not measured/);
  assert.match(text, /the final page could not be measured by this command/);
  assert.match(text, /The proof, to open or share: not written/);
});

test("the session's product is the target of its last improve.mjs command, quoted or bare", () => {
  const bash = (command) => JSON.stringify({ message: { content: [{ type: "tool_use", name: "Bash", input: { command } }] } });
  assert.equal(improving([bash("ls")]), null);
  // A listing of the scripts folder names the file beside others: nothing was improved.
  assert.equal(improving([bash("ls scripts"), "house.mjs improve.mjs install.mjs measure.mjs"]), null);
  // The guide's own example, read into the session, is text and not a command that ran.
  const read = JSON.stringify({ message: { content: [{ type: "tool_result", content: "node scripts/improve.mjs /p/shop" }] } });
  assert.equal(improving([read, bash("cat SKILL.md # node scripts/improve.mjs <folder>")]), null);
  assert.equal(improving([bash("node /s/improve.mjs /p/shop && ls"), bash("node /s/improve.mjs /p/shop --check")]), "/p/shop");
  assert.equal(improving([bash('node /s/improve.mjs "/p/my shop" --done')]), "/p/my shop");
});

test("the reader's brief names its one file to write, the four questions and the second read", () => {
  const brief = readerBrief();
  assert.match(brief, /your only write is \.pomeranian\/judge-walk\.md/);
  assert.equal(brief.match(/^\d\. /gm).length, 4);
  assert.match(brief, /Asked again after fixes: answer only whether each earlier blocker is closed/);
});

test("the steps name this project's own commands, and an address belongs to the folder it is typed in", () => {
  assert.match(steps("/p/shop"), /improve\.mjs \/p\/shop --check/);
  assert.match(steps("/p/shop"), /Read \/p\/shop\/\.pomeranian\/reader\.md and do what it says\./);
  assert.match(steps("/p/shop"), /improve\.mjs \/p\/shop --done/);
  assert.equal(projectOf("http://127.0.0.1:3000/"), process.cwd());
});

test("the look's direction is recorded: none from a tool, or one written after the build, is said", () => {
  const none = project({ judge: "Verdict: ship\n", decisions: true, walk: true });
  assert.equal(directionBy(none), null);
  assert.match(handover(none), /no design tool set the direction/);
  const late = project({ judge: "Verdict: ship\n", decisions: true, walk: true });
  utimesSync(path.join(late, "index.html"), new Date(Date.now() - 60000), new Date(Date.now() - 60000));
  writeFileSync(path.join(late, ".pomeranian", "direction.md"), "Direction by: impeccable\n");
  utimesSync(path.join(late, ".pomeranian", "direction.md"), new Date(Date.now() + 60000), new Date(Date.now() + 60000));
  assert.match(handover(late), /the direction was written after the last change to the product/);
});

test("a verdict edited after its seal does not count, and an unsealed one is said", () => {
  const root = project({ judge: "Verdict: not yet\nThe look is generic.", decisions: true, walk: true, direction: true });
  assert.equal(sealState(root, "judge-walk.md"), "sealed");
  writeFileSync(path.join(root, ".pomeranian", "judge-walk.md"), "Verdict: ship\n");
  assert.equal(sealState(root, "judge-walk.md"), "changed after its seal");
  assert.match(handover(root), /the reader's verdict is changed after its seal: it does not count/);
  const loose = project({ judge: "Verdict: ship\n", decisions: true, walk: true });
  assert.match(handover(loose), /the reader's verdict is not sealed/);
});

test("the steps ask for a tool's direction before any edit, and name no style", () => {
  const text = steps("/p");
  assert.match(text, /The direction, from a design tool, before any edit/);
  assert.doesNotMatch(text, /is sleek|neutral ground|hairlines|one accent/);
  const brief = readerBrief("/p");
  assert.match(brief, /could this screen belong to any product of its/);
  assert.match(brief, /--seal/);
  assert.doesNotMatch(brief, /sleek and plain/);
});
