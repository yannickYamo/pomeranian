import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { commands, held, resultFile, skillsUsed, waiting } from "../run-gate.mjs";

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

test("a run that routed is held until its result checks valid with the brief", () => {
  assert.match(held(commands([...route, ...measure])), /routed or wrote BRIEF.md, and its result has not passed/);
  assert.match(held(commands(route)), /has not passed the check \(measure the build/);
  assert.match(
    held(commands([...route, ...measure, ...check("result: 2 problem(s)\n  routed tool animate not run")])),
    /routed tool animate not run/,
  );
  assert.equal(held(commands([...route, ...measure, ...check("result: valid, unverified; tools 9/9 ran")])), null);
});

test("the last check is run again: its printed answer is a claim, and a check without the brief does not count", () => {
  const runs = commands([...route, ...measure, ...check("result: valid, verified")]);
  assert.match(
    held(
      runs,
      null,
      () => [],
      () => "result: 1 problem(s)\n  routed tool animate not run",
    ),
    /run again by the gate:\nresult: 1 problem/,
  );
  assert.equal(
    held(
      runs,
      null,
      () => [],
      () => "result: valid, verified",
    ),
    null,
  );
  assert.ok(held(commands([...route, ...measure, ...ran("node scripts/result-check.mjs r.json", "result: valid, verified")])));
});

test("listing effects or tool cards, or no routing at all, is never held", () => {
  assert.equal(held(commands([...ran("node scripts/route.mjs --effects motion"), ...measure])), null);
  assert.equal(held(commands(ran("node scripts/route.mjs --tool gsap"))), null);
  // Finding or reading the script is not a run of it.
  assert.equal(held(commands(ran("find / -name route.mjs -path '*pomeranian*' | head -3"))), null);
  assert.equal(held(commands(ran("cat scripts/route.mjs references/tools.md"))), null);
  assert.match(held(commands(ran('node "/a b/scripts/route.mjs" .pomeranian/BRIEF.md'))), /BRIEF\.md/);
  assert.equal(held(commands([...measure, "not json"])), null);
});

test("writing a brief starts a run as routing one does", () => {
  const wrote = JSON.stringify({
    message: { content: [{ type: "tool_use", id: "w", name: "Write", input: { file_path: "/p/BRIEF.md" } }] },
  });
  assert.match(held(commands([wrote, ...measure])), /wrote \/p\/BRIEF.md/);
  assert.equal(held(commands([wrote, ...measure, ...check("result: valid, provisional")])), null);
  const judge = JSON.stringify({
    message: { content: [{ type: "tool_use", id: "j", name: "Write", input: { file_path: "/p/.pomeranian/judge-walk.md" } }] },
  });
  assert.equal(held(commands([judge, ...measure])), null);
});

test("a result checked against another brief does not release this brief's run", () => {
  const other = ran("node scripts/result-check.mjs .pomeranian/result.json --brief home-brief.md", "result: valid, provisional");
  const routed = ran("node scripts/route.mjs checkout-brief.md");
  assert.match(held(commands([...routed, ...measure, ...other])), /routed or wrote checkout-brief\.md/);
  const own = ran("node scripts/result-check.mjs .pomeranian/result.json --brief ./checkout-brief.md", "result: valid, provisional");
  assert.equal(held(commands([...routed, ...measure, ...other, ...own])), null);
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

test("a review step skipped while its tool is installed is refused", async () => {
  const { reviewProblems } = await import("../measure/result-rules.mjs");
  const dir = mkdtempSync(path.join(os.tmpdir(), "rv-"));
  writeFileSync(
    path.join(dir, "trace.jsonl"),
    ["scan", "layout", "type", "critique", "polish", "finish", "verdict"]
      .map((step) =>
        JSON.stringify({
          event: "review_step",
          status: "ok",
          data: step === "polish" ? { step, tool: "impeccable polish", skipped: "not loaded" } : { step, tool: "t", findings: 0, fixed: 0 },
        }),
      )
      .join("\n"),
  );
  const tools = path.join(path.dirname(new URL(import.meta.url).pathname), "../fixtures/tools");
  process.env.POMERANIAN_TOOLS_DIR = tools;
  try {
    const found = reviewProblems({ receipts: { review: "trace.jsonl" } }, { tools: [] }, path.join(dir, "result.json"));
    assert.match(found.join(), /polish: skipped while impeccable is installed/);
  } finally {
    delete process.env.POMERANIAN_TOOLS_DIR;
  }
});

test("a brief written from the shell starts a run as one written with a tool does", () => {
  const heredoc = ran("mkdir -p .pomeranian && cat > .pomeranian/BRIEF.md <<'EOF'\n- **Asked:** a page\nEOF");
  assert.match(held(commands([...heredoc, ...measure])), /routed or wrote \.pomeranian\/BRIEF\.md, and its result has not passed/);
  assert.match(held(commands(ran('printf "x" | tee "docs/design brief.md"'))), /wrote docs\/design brief\.md/);
  assert.equal(held(commands([...ran("cat .pomeranian/BRIEF.md"), ...measure])), null);
  // Naming a brief, or writing a file whose name only contains the word, writes no brief.
  for (const other of [
    "node build.js 2>brief-errors.md",
    'git commit -m "notes -> BRIEF.md updated"',
    "ls > debrief.md",
    "git log > docs/briefing-notes.md",
  ])
    assert.equal(held(commands([...ran(other), ...measure])), null, other);
});

test("routing a brief with a flag before it is still routing", () => {
  assert.match(held(commands([...ran("node scripts/route.mjs --json BRIEF.md"), ...measure])), /routed or wrote/);
});

test("asking the router for its help or a tool's card routes no brief", () => {
  assert.equal(held(commands([...ran("node scripts/route.mjs --help"), ...ran("node scripts/route.mjs --tool shadcn"), ...measure])), null);
});

test("a stop while an agent the session started is still running is a wait, never a hold", () => {
  const judge = { id: "a1", type: "subagent", status: "running", agent_type: "pomeranian:pomeranian-judge" };
  assert.equal(waiting({ background_tasks: [judge] }), true);
  assert.equal(waiting({ background_tasks: [{ id: "s1", type: "shell", status: "running" }] }), false);
  assert.equal(waiting({ background_tasks: [] }), false);
  assert.equal(waiting({}), false);
  // A sub-agent's own stop is held as before: the tasks listed are its parent's, itself among them.
  assert.equal(waiting({ agent_id: "a1", background_tasks: [judge] }), false);
});

test("asking the router for a piece routes nothing, and the words asked are never taken for the brief", () => {
  assert.equal(held(commands(ran('node scripts/route.mjs --find "a booking calendar"'))), null);
  assert.equal(held(commands(ran('node scripts/route.mjs --find "undo" --for BRIEF.md --json'))), null);
  assert.match(held(commands(ran('node scripts/route.mjs --ask "make it calmer" BRIEF.md'))), /routed or wrote BRIEF\.md,/);
  assert.match(held(commands(ran("node scripts/route.mjs 'my project/BRIEF.md'"))), /routed or wrote my project\/BRIEF\.md,/);
});
