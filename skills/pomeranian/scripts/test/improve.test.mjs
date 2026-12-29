// The hand-over of an improved product: written from the files, with what was not done said.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  changedSince,
  commission,
  handover,
  LEAD_AGENTS,
  improving,
  judgeOf,
  quoted,
  verdictOf,
  picturesLine,
  productFile,
  projectOf,
  readerBrief,
  scopeOf,
  seal,
  sealState,
  steps,
  team,
  walkOf,
  whyNot,
} from "../improve.mjs";
import { handOver, startLead } from "../measure/lead.mjs";
import { route } from "../measure/routing.mjs";

const found = (fail = {}, warn = {}) => ({ fail, warn, info: {} });
const report = (fail, warn) => ({
  at: "t",
  report: { url: "http://x/", widths: [{ width: 1280, states: { "as loaded": found(fail, warn) } }] },
});

function project({ judge, decisions, walk, sealed } = {}) {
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
  if (judge && sealed) seal(root);
  return root;
}

test("a finished run hands over the two measures and the reader's verdict, with nothing left open", () => {
  const root = project({ judge: "Verdict: ship\nNo blockers.", decisions: true, walk: true, sealed: true });
  // The page was last changed before the reader read it.
  utimesSync(path.join(root, "index.html"), new Date(Date.now() - 60000), new Date(Date.now() - 60000));
  const text = handover(root, new Date("2026-01-02T03:04:00Z"));
  assert.match(text, /^# Hand-over, 2026-01-02 03:04 UTC/);
  assert.match(text, /- failing checks: 2 → 0\n- warnings: 1 → 0/);
  assert.match(text, /The reader: ship \(\.pomeranian\/judge-walk\.md, sealed\)/);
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
  const noted = project({ judge: "Verdict: ship\n", decisions: true, walk: true, sealed: true });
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

test("a verdict edited after its seal does not count, and an unsealed one is said", () => {
  const root = project({ judge: "Verdict: not yet\nThe look is generic.", decisions: true, walk: true, sealed: true });
  assert.equal(sealState(root, "judge-walk.md"), "sealed");
  writeFileSync(path.join(root, ".pomeranian", "judge-walk.md"), "Verdict: ship\n");
  assert.equal(sealState(root, "judge-walk.md"), "changed after its seal");
  assert.match(handover(root), /the reader's verdict is changed after its seal: it does not count/);
  const loose = project({ judge: "Verdict: ship\n", decisions: true, walk: true });
  assert.match(handover(loose), /the reader's verdict is not sealed/);
});

const shaped = { kind: "commission", lead: "impeccable", shaped: true, calls: [] };

test("the hand-over says what the design lead did, from the session's own record", () => {
  const root = project({ judge: "Verdict: ship\n", decisions: true, walk: true, sealed: true });
  utimesSync(path.join(root, "index.html"), new Date(Date.now() - 60000), new Date(Date.now() - 60000));
  const good = handover(root, new Date(), true, shaped);
  assert.match(good, /The design lead: impeccable was given the whole assignment, before the build it shaped/);
  assert.match(good, /Nothing was left unverified\.$/);
  const planned = handover(root, new Date(), true, { kind: "planning", lead: "impeccable", shaped: false, calls: [] });
  assert.match(planned, /- impeccable was asked only to plan: the build is the builder's own/);
  assert.match(
    handover(root, new Date(), true, { kind: "none", lead: null, shaped: false, calls: [] }),
    /- no design lead was commissioned/,
  );
  assert.match(
    handover(root, new Date(), true, { ...shaped, shaped: false }),
    /commissioned after the last change to the product: it shaped nothing/,
  );
  assert.match(
    handover(root, new Date(), true, null),
    /- no design lead was routed, and the session's record was not found: whether one was commissioned is unverified/,
  );
  // A lead that was routed and briefed left its own record: a missing transcript is not a skipped lead.
  writeFileSync(path.join(root, ".pomeranian", "lead.json"), JSON.stringify({ at: "2026-01-02T03:04:05.000Z", lead: "impeccable" }));
  assert.match(
    handover(root, new Date(), true, null),
    /- impeccable was routed and briefed \(2026-01-02 03:04 UTC\); the session's record was not found, so whether it built the look is unverified/,
  );
  // A fix needs no lead.
  writeFileSync(path.join(root, ".pomeranian", "decisions.md"), "**Scope:** fix\nwho: the desk");
  assert.equal(scopeOf(root), "fix");
  assert.match(handover(root, new Date(), true, null), /a fix, not a redesign: no design lead was needed/);
});

test("a final page axe could not read is said unverified", () => {
  const root = project({ judge: "Verdict: ship\n", decisions: true, walk: true, sealed: true });
  const report = (warn) => ({
    at: "t",
    report: { url: "http://x/", widths: [{ width: 1280, states: { "as loaded": { fail: {}, warn, info: {} } } }] },
  });
  writeFileSync(
    path.join(root, ".pomeranian", "after", "report.json"),
    JSON.stringify(report({ "axe was asked for and not run": ["no copy"] })),
  );
  assert.match(handover(root), /axe could not run on the final page: its accessibility is unverified/);
});

test("a walk written under another name is found and used, and said", () => {
  const root = project({ decisions: true });
  assert.equal(walkOf(root), null);
  writeFileSync(path.join(root, ".pomeranian", "overview.walk.mjs"), "export default async () => {}");
  assert.equal(walkOf(root), path.join(".pomeranian", "overview.walk.mjs"));
  assert.match(
    handover(root),
    /the walk was written as \.pomeranian\/overview\.walk\.mjs, not \.pomeranian\/walk\.mjs: it was found and used/,
  );
});

test("PRODUCT.md carries the decisions and keeps what the owner wrote", () => {
  const ours = productFile("", "Scope: redesign\nWho: the desk");
  assert.match(ours, /^<!-- pomeranian:/);
  assert.match(productFile(ours, "Who: the dispatcher"), /Who: the dispatcher/);
  assert.doesNotMatch(productFile(ours, "Who: the dispatcher"), /the desk/);
  const owner = "# Tidy\nOur voice is dry. Never use orange.\n";
  const once = productFile(owner, "Who: the desk");
  assert.ok(once.startsWith(owner.trimEnd()));
  const twice = productFile(once, "Who: the dispatcher");
  assert.match(twice, /Never use orange/);
  assert.match(twice, /Who: the dispatcher/);
  assert.doesNotMatch(twice, /Who: the desk/);
  assert.equal(twice.match(/pomeranian:start/g).length, 1);
});

test("the router's rows give one lead, the specialists for this product's gaps, and what the lead covers", () => {
  const rows = [
    { tool: "impeccable", part: "directions", why: "an existing product", installed: true },
    { tool: "design-taste-frontend", part: "critique", why: "advises", installed: true },
    { tool: "dataviz", part: "chart", why: "a chart that reads right", installed: true },
    { tool: "accessibility", part: "accessibility", why: "a complex widget", installed: true },
    { tool: "frontend-a11y", part: "accessibility", why: "React patterns", installed: true },
    { tool: "modern-web-guidance", part: "platform", why: "every build: its search", installed: true },
    { tool: "make-interfaces-feel-better", part: "polish", why: "every finish", installed: true },
  ];
  const t = team(rows);
  assert.equal(t.lead.tool, "impeccable");
  assert.deepEqual(
    t.contributors.map((r) => r.tool),
    ["dataviz", "accessibility"],
  );
  assert.deepEqual(t.covered, ["modern-web-guidance", "make-interfaces-feel-better"]);
  const none = team([{ ...rows[0], installed: false }, rows[2]]);
  assert.equal(none.lead, null);
  assert.equal(none.missing.tool, "impeccable");
});

test("the steps and the commission give the lead the whole assignment and name no style", () => {
  const text = steps("/p");
  assert.match(text, /2\. A redesign: run node .*improve\.mjs \/p --lead\n\s+It routes the design lead from your decisions/);
  assert.match(text, /The lead builds\s+the look/);
  assert.match(text, /Scope: redesign, or fix/);
  assert.match(text, /which can disappear, be answered from what the product already has/);
  assert.doesNotMatch(text, /sleek|neutral ground|hairlines|one accent|shape/);
  const words = commission("impeccable", "/p");
  assert.match(words, /The whole assignment is yours/);
  assert.doesNotMatch(words, /\b(shape|direction only|no code|quiet|sleek|calm|bold)\b/i);
  const brief = readerBrief("/p");
  assert.match(brief, /could belong to any product of its/);
  assert.match(brief, /name any action a reasonable alternative would remove/);
  assert.match(brief, /--seal/);
  assert.doesNotMatch(brief, /sleek and plain|Load the impeccable skill/);
});

test("the lead is routed once, after the decisions, with the product said to exist; its brief and agent follow", () => {
  const tools = [path.join(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/tools")];
  const empty = { counts: { fail: 0, warn: 0, borrowed: 0, slots: 0 }, findings: [] };
  // A public page with a form: a new one is led by Taste, an existing one is edited by Impeccable.
  const decisions = "Scope: redesign\n- **Register:** public page\n- **Needs:** form\n";
  assert.equal(team(route(decisions, tools).tools, "public page").lead.tool, "design-taste-frontend");
  const routing = route(decisions, tools, "", empty);
  assert.ok(routing.baseline);
  const project = mkdtempSync(path.join(os.tmpdir(), "lead-"));
  const said = handOver(routing, project, path.join(project, ".pomeranian", "decisions.md"), decisions, false);
  assert.match(said, /Start one agent, pomeranian:pomeranian-lead-impeccable/);
  assert.match(said, /check that the journey in the decisions is the one built/);
  const brief = readFileSync(path.join(project, ".pomeranian", "lead.md"), "utf8");
  assert.match(brief, /impeccable is your method/);
  assert.match(brief, /Read .*decisions\.md: who it is for, what stays/);
  assert.match(brief, /^2\. Redesign .*The whole assignment is yours/m);
  assert.match(brief, /its dealing step; never settle on the first idea/);
  assert.match(readFileSync(path.join(project, "PRODUCT.md"), "utf8"), /Register:\*\* public page/);
  // A lead without an agent here is loaded as a skill; none installed is said.
  assert.match(startLead("/p", { tool: "some-lead", agent: null }), /load it with the Skill tool/);
  assert.match(startLead("/p", null), /No design lead is installed/);
  assert.equal(LEAD_AGENTS.impeccable, "pomeranian-lead-impeccable");
});

test("the product is compared with what the reader read by content, and what changed is named", () => {
  const root = project({ judge: "Verdict: ship\n", decisions: true, walk: true });
  mkdirSync(path.join(root, "old"));
  writeFileSync(path.join(root, "old", "v0.html"), "<p>kept</p>");
  writeFileSync(path.join(root, "app.js"), "let a = 1;");
  seal(root);
  const judge = path.join(root, ".pomeranian", "judge-walk.md");
  // Files written again with the same text (an archive unpacked, a checkout) are not a change.
  const later = new Date(Date.now() + 3_600_000);
  for (const file of ["index.html", "app.js", path.join("old", "v0.html")]) utimesSync(path.join(root, file), later, later);
  assert.deepEqual(changedSince(root, judge), []);
  assert.doesNotMatch(handover(root), /the product changed after the reader's answer/);
  // A change of content is one, as is a new file and a removed one; the notes of the run are not.
  writeFileSync(path.join(root, "app.js"), "let a = 2;");
  writeFileSync(path.join(root, "extra.css"), "a{}");
  writeFileSync(path.join(root, "NOTES.md"), "later");
  assert.deepEqual(changedSince(root, judge), ["app.js", "extra.css"]);
  assert.match(
    handover(root),
    /- the product changed after the reader's answer \(app\.js, extra\.css\): the verdict is on the page before those changes/,
  );
});

test("a seal without the product's content falls back to the time of change", () => {
  const root = project({ judge: "Verdict: ship\n", decisions: true, walk: true });
  const judge = path.join(root, ".pomeranian", "judge-walk.md");
  writeFileSync(path.join(root, ".pomeranian", "seal.json"), JSON.stringify({ file: "judge-walk.md", sha256: "x" }));
  const before = new Date(Date.now() - 60_000);
  utimesSync(path.join(root, "index.html"), before, before);
  assert.deepEqual(changedSince(root, judge), []);
  const later = new Date(Date.now() + 60_000);
  utimesSync(path.join(root, "index.html"), later, later);
  assert.deepEqual(changedSince(root, judge), ["index.html"]);
});

test("the address of a file on this machine belongs to that file's folder", () => {
  const root = project();
  mkdirSync(path.join(root, "app"));
  writeFileSync(path.join(root, "app", "index.html"), "<p>x</p>");
  assert.equal(projectOf(`file://${path.join(root, "app", "index.html")}`), path.join(root, "app"));
  assert.equal(projectOf("http://127.0.0.1:1/x"), process.cwd());
  assert.equal(projectOf("file:///no/such/page.html"), process.cwd());
});

test("a measure that measured nothing says why: its process, and what the measure itself recorded", () => {
  const root = project();
  const since = Date.now() - 1000;
  assert.equal(whyNot(root, since, { text: "" }), "");
  const refused = "the measure's own process could not be started (EPERM)";
  assert.equal(whyNot(root, since, { text: "", refused }), refused);
  const record = path.join(root, ".pomeranian", "measure-last.json");
  writeFileSync(
    record,
    JSON.stringify({
      at: new Date().toISOString(),
      exit: 2,
      states: 0,
      stopped: "A browser is installed and could not be started here: EPERM",
    }),
  );
  assert.equal(whyNot(root, since, { text: "", refused }), `${refused}; A browser is installed and could not be started here: EPERM`);
  // What the measure already printed is not said twice, and a record of an earlier run says nothing of this one.
  assert.equal(whyNot(root, since, { text: "A browser is installed and could not be started here: EPERM" }), "");
  assert.equal(whyNot(root, Date.now() + 60_000, { text: "" }), "");
  assert.match(
    handover(root, new Date(), false, undefined, refused),
    /- the final page could not be measured by this command \(the measure's own process could not be started \(EPERM\)\): the numbers/,
  );
});

test("a check names the pictures it took, and none is said, never a path to an empty folder", () => {
  const root = project();
  const since = Date.now() - 1000;
  assert.equal(picturesLine(root, since), "No picture was taken by this check.");
  mkdirSync(path.join(root, ".pomeranian", "shots"), { recursive: true });
  const shot = path.join(root, ".pomeranian", "shots", "1280-as-loaded.png");
  writeFileSync(shot, "");
  writeFileSync(path.join(root, ".pomeranian", "shots", "shots.json"), "{}");
  assert.equal(picturesLine(root, since), "Pictures: 1 in .pomeranian/shots/");
  const old = new Date(Date.now() - 3_600_000);
  utimesSync(shot, old, old);
  assert.equal(picturesLine(root, since), "No picture was taken by this check: the 1 in .pomeranian/shots/ show an earlier page.");
});

test("the reader tries what a walk from empty to done does not, and does not ship a page it did not see", () => {
  const brief = readerBrief("/p");
  assert.match(brief, /change something\s+already saved and save again/);
  assert.match(brief, /one undo, the whole edit/);
  assert.match(brief, /remove the last item/);
  assert.match(brief, /compare what is exported or shared\s+with what was chosen/);
  assert.match(brief, /you did not see the page: the\s+verdict is "not yet"/);
});

test("the verdict read is the reader's own file, and a verdict that is not ship is said open", () => {
  const root = project({ judge: "Verdict: not yet\nThe save loses the notes.", decisions: true, walk: true });
  // Another judge file beside it never stands in for the one the reader was asked to write.
  writeFileSync(path.join(root, ".pomeranian", "judge-art.md"), "Verdict: ship\n");
  assert.equal(judgeOf(root), "judge-walk.md");
  assert.equal(seal(root).file, "judge-walk.md");
  const text = handover(root);
  assert.match(text, /The reader: not yet/);
  assert.match(text, /- the reader's verdict is "not yet", not ship: what it names is still open/);
  assert.doesNotMatch(text, /Nothing was left unverified/);
  assert.equal(verdictOf("**Verdict: ship**\n"), "ship");
  assert.equal(verdictOf("# Verdict: not yet\n"), "not yet");
  assert.equal(verdictOf("It looks fine.\n"), null);
  writeFileSync(path.join(root, ".pomeranian", "judge-walk.md"), "It looks fine.\n");
  assert.match(handover(root), /judge-walk\.md has no "Verdict:" line, so it gives no verdict/);
});

test("the commands printed run as printed: a path with a space is quoted, and the reader's file is in the project", () => {
  assert.equal(quoted("/p/shop"), "/p/shop");
  assert.equal(quoted("/p/my shop"), "'/p/my shop'");
  assert.equal(quoted("/p/it's"), "'/p/it'\\''s'");
  const text = steps("/p/my shop/index.html", "/p/my shop");
  assert.match(text, /improve\.mjs '\/p\/my shop\/index\.html' --check/);
  assert.match(text, /Read \/p\/my shop\/\.pomeranian\/reader\.md and do what it says/);
  assert.match(readerBrief("/p/my shop", "/p/my shop"), /improve\.mjs '\/p\/my shop' --seal/);
  const bash = (command) => JSON.stringify({ message: { content: [{ type: "tool_use", name: "Bash", input: { command } }] } });
  assert.equal(improving([bash("node /s/improve.mjs '/p/my shop' --done")]), "/p/my shop");
  assert.equal(improving([bash('node "/s dir/improve.mjs" /p/shop --check')]), "/p/shop");
});
