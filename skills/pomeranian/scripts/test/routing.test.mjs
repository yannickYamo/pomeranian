// Tool routing from the brief, the ledger result-check holds a run to, and the report across runs.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { contradictions, toolLedger, toolProblems, toolSummary, unbacked } from "../measure/result-rules.mjs";
import { route, TABLE } from "../measure/routing.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name) => path.join(here, "../fixtures", name);
const tools = [fixture("tools")];
const publicBrief = readFileSync(fixture("brief-public.md"), "utf8");
const appBrief = readFileSync(fixture("brief-app.md"), "utf8");
const good = JSON.parse(readFileSync(fixture("result-good.json"), "utf8"));
const names = (routing) => routing.tools.map((t) => t.tool);
const entry = (tool, fields = {}) => ({ tool, part: "p", why: "w", ran: true, ...fields });
// Every routed tool in the ledger, run: the clean case each test breaks one way.
const ranAll = (routing) => routing.tools.map((t) => entry(t.tool, t.installed ? {} : { ran: false, skipped_why: "not installed" }));

test("every tool in the routing table is named in references/tools.md", () => {
  const guide = readFileSync(path.join(here, "../../references/tools.md"), "utf8");
  for (const row of TABLE) for (const name of [row.label, row.tool]) assert.ok(guide.includes(name), `${name} is not in tools.md`);
});

test("Taste is routed on a public page and never on an app screen", () => {
  const pub = route(publicBrief, tools);
  const app = route(appBrief, tools);
  assert.equal(pub.surface, "public page");
  assert.equal(app.surface, "app screen");
  assert.ok(names(pub).includes("design-taste-frontend"));
  assert.ok(!names(app).includes("design-taste-frontend"));
  assert.ok(names(app).includes("impeccable"));
  assert.equal(app.tools.find((t) => t.tool === "impeccable").part, "directions");
});

test("a tool that is not installed is listed as such, never an error", () => {
  const emil = route(appBrief, tools).tools.find((t) => t.tool === "emil-design-eng");
  assert.equal(emil.installed, false);
  assert.equal(
    route(appBrief, ["/no/such/folder"]).tools.every((t) => !t.installed),
    true,
  );
});

test("motion is routed when the brief has a delight moment or a picture, not on a quiet work screen", () => {
  const pub = route(publicBrief, tools);
  assert.ok(["animate", "choreograph", "transitions-dev"].every((t) => names(pub).includes(t)));
  assert.match(pub.tools.find((t) => t.tool === "animate").why, /kiln glows/);
  assert.ok(!names(route(appBrief, tools)).some((t) => ["animate", "choreograph"].includes(t)));
  assert.ok(names(route(appBrief.replace("Visuals:** none", "Visuals:** the ticket strip"), tools)).includes("choreograph"));
});

test("a form routes hostile content and accessibility", () => {
  assert.ok(["break-ui", "accessibility"].every((t) => names(route(appBrief, tools)).includes(t)));
});

test("with a brief, a routed and installed tool left out of the ledger is named with why it was routed", () => {
  const routing = route(appBrief, tools);
  const result = { ...good, tools: ranAll(routing).filter((t) => t.tool !== "break-ui") };
  assert.deepEqual(toolProblems(result, routing, appBrief), [
    "routed tool break-ui not run: user-entered content: worst-case data (not in the ledger)",
  ]);
  assert.deepEqual(toolProblems({ ...good, tools: ranAll(routing) }, routing, appBrief), []);
});

test("for time or budget is refused at standard and thorough, taken at quick", () => {
  const routing = route(appBrief, tools);
  const skipped = (why, effort) => ({
    ...good,
    effort,
    tools: ranAll(routing).map((t) => (t.tool === "break-ui" ? { ...t, ran: false, skipped_why: why } : t)),
  });
  assert.match(
    toolProblems(skipped("for time", undefined), routing, appBrief).join(),
    /routed tool break-ui not run: .*"for time" is not accepted at standard/,
  );
  assert.match(toolProblems(skipped("budget", "thorough"), routing, appBrief).join(), /not accepted at thorough/);
  assert.deepEqual(toolProblems(skipped("for time", "quick"), routing, appBrief), []);
  assert.match(toolProblems(skipped("for time"), null).join(), /tool break-ui not run/);
  assert.deepEqual(toolProblems(skipped("needs a person: no unattended path"), routing, appBrief), []);
});

test("not installed must be true, and a brief: reason must quote the brief", () => {
  const routing = route(appBrief, tools);
  const skipped = (why) => ({
    ...good,
    tools: ranAll(routing).map((t) => (t.tool === "break-ui" ? { ...t, ran: false, skipped_why: why } : t)),
  });
  assert.match(toolProblems(skipped("not installed"), routing, appBrief).join(), /it is installed/);
  assert.deepEqual(toolProblems(skipped("brief: the queue, a ticket with its reply form"), routing, appBrief), []);
  assert.match(toolProblems(skipped("brief: the owner said no"), routing, appBrief).join(), /the brief does not say/);
});

test("a skip without a reason and a receipt that does not exist are named", () => {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), "pomeranian-ledger-")));
  writeFileSync(path.join(dir, "detect.txt"), "clean");
  const result = {
    ...good,
    tools: [entry("impeccable", { receipt: "detect.txt" }), entry("animate", { receipt: "gone.txt" }), entry("x", { ran: false })],
  };
  const file = path.join(dir, "result.json");
  assert.match(contradictions(result).join(), /result.tools\[2\] \(x\) did not run and skipped_why does not say why/);
  assert.deepEqual(unbacked(result, file), ["the receipt of animate, gone.txt, does not exist"]);
});

test("without a brief only the ledger's own rules apply, and the summary counts it", () => {
  const result = {
    ...good,
    tools: [entry("impeccable"), entry("Taste"), entry("emil-design-eng", { ran: false, skipped_why: "not installed" })],
  };
  assert.deepEqual(toolProblems(result, null), []);
  const ledger = toolLedger(result, null);
  assert.equal(ledger[1].tool, "design-taste-frontend");
  assert.equal(toolSummary(ledger), "tools 2/3 ran (skipped: emil-design-eng — not installed)");
  assert.equal(toolSummary(toolLedger(good, null)), "no tool ledger");
  const routed = toolLedger(good, route(appBrief, tools));
  assert.ok(routed.some((t) => t.tool === "emil-design-eng" && t.skipped_why === "not installed"));
  assert.ok(routed.some((t) => t.tool === "break-ui" && t.skipped_why === "not in the ledger"));
});

test("the report counts runs, tool run rates, skip reasons and failing checks", () => {
  const out = execFileSync(process.execPath, [path.join(here, "../report.mjs"), fixture("runs.jsonl")], { encoding: "utf8" });
  assert.match(out, /^runs: 3; blocked \(1\), invalid \(1\), verified \(1\); 1 unreadable lines$/m);
  assert.match(out, /^animate\s+1\/2\s+50%\s+for time \(1\)$/m);
  assert.match(out, /^emil-design-eng\s+0\/2\s+0%\s+not installed \(2\)$/m);
  assert.match(out, /^impeccable\s+2\/2\s+100%$/m);
  assert.match(out, /^failing checks \(3 run records\): contrast \(2\), tap target \(1\)$/m);
  assert.match(out, /^cost: 10\.0 min, 1000 tokens in all$/m);
});
