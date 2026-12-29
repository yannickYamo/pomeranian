import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { JUDGES, LEAD_FIRST, note, refusal, ROUTE_FIRST } from "../start-gate.mjs";

const use = (name, input) => JSON.stringify({ message: { content: [{ type: "tool_use", id: String(Math.random()), name, input }] } });
const brief = use("Write", { file_path: "/p/BRIEF.md", content: "- **Asked:** a page" });
const judging = () => use("Agent", { subagent_type: "pomeranian:pomeranian-judge", prompt: "judge" });
const judge = judging();
const write = { tool_name: "Write", tool_input: { file_path: "/p/index.html" } };
const start = { tool_name: "Agent", tool_input: { subagent_type: "pomeranian:pomeranian-judge" } };
// A note already given, as Claude Code keeps it in the transcript.
const told = (text) => JSON.stringify({ attachment: { type: "hook_additional_context", content: [text] } });

test("a build written before its brief is routed is told once, with the command, and never refused", () => {
  assert.match(note(write, [brief]), /^Pomeranian: a build starts from its routed brief.*: node .*route\.mjs \/p\/BRIEF\.md/);
  assert.match(note(write, [brief]), /this call went through/);
  assert.equal(refusal(write, [brief]), null);
  assert.equal(note(write, [brief, told(`${ROUTE_FIRST}, and`)]), null);
  assert.doesNotMatch(note(write, [brief, use("Bash", { command: "node scripts/route.mjs /p/BRIEF.md" })]) ?? "", /routed brief/);
});

test("a session with no brief, the brief itself, the run's own notes and an agent's start get no note", () => {
  assert.equal(note(write, [use("Bash", { command: "ls" })]), null);
  assert.equal(note({ tool_name: "Edit", tool_input: { file_path: "/p/BRIEF.md" } }, [brief]), null);
  assert.equal(note({ tool_name: "Write", tool_input: { file_path: "/p/.pomeranian/context.md" } }, [brief]), null);
  assert.equal(note(start, [brief]), null);
});

test("a build gets a fixed number of judges, twice as many on a thorough brief; other agents are never counted", () => {
  const two = [brief, judge, judging()];
  assert.equal(refusal(start, [brief, judge]), null);
  assert.match(refusal(start, two), new RegExp(`^Pomeranian: ${JUDGES.standard} judges have judged this build`));
  assert.equal(
    refusal(start, two, () => "- **Effort:** thorough"),
    null,
  );
  assert.equal(refusal({ tool_name: "Agent", tool_input: { subagent_type: "general-purpose" } }, two), null);
});

test("a run that loaded the skill and wrote no brief is told to write and route one, once", () => {
  const skill = use("Skill", { skill: "pomeranian:pomeranian" });
  assert.match(note(write, [skill]), /the brief .* then node .*route\.mjs BRIEF\.md/);
  assert.equal(note(write, [use("Skill", { skill: "pomeranian:pomeranian-review" })]), null);
  // Asking the router for a piece is not routing a brief.
  const asked = use("Bash", { command: 'node scripts/route.mjs --find "a booking calendar"' });
  assert.match(note(write, [skill, asked]), /the brief .* then node .*route\.mjs BRIEF\.md/);
});

test("a judge started in the background is refused: its report is the call's answer", () => {
  const background = { tool_name: "Agent", tool_input: { subagent_type: "pomeranian:pomeranian-judge", run_in_background: true } };
  assert.match(refusal(background, [brief]), /start the judge in the foreground/);
});

test("a build written or measured from the shell before routing is told as one written with a tool is", () => {
  const bash = (command) => ({ tool_name: "Bash", tool_input: { command } });
  assert.match(note(bash("cat > style.css <<'EOF'\nbody{}\nEOF"), [brief]), /starts from its routed brief/);
  assert.match(note(bash("node scripts/measure.mjs http://127.0.0.1:8000/ --steps walk.mjs"), [brief]), /routed brief/);
  for (const other of [
    "ls -la",
    "cat > BRIEF.md <<'EOF'\nx\nEOF",
    "npm pack @fontsource/inter",
    "node scripts/measure.mjs --help",
    "cat style.css",
  ])
    assert.equal(note(bash(other), [brief]), null, other);
});

test("the call being asked about is not counted as a judge already started, and one call on two lines counts once", () => {
  const first = JSON.stringify({
    message: { content: [{ type: "tool_use", id: "a", name: "Agent", input: { subagent_type: "pomeranian:pomeranian-judge" } }] },
  });
  const second = first.replace('"id":"a"', '"id":"b"');
  assert.equal(refusal({ ...start, tool_use_id: "b" }, [brief, first, first, second]), null);
  assert.match(refusal({ ...start, tool_use_id: "c" }, [brief, first, second]), /2 judges have judged/);
});

test("a loop that waits on a background task's output file is refused; reading the file once is not", () => {
  const bash = (command) => ({ tool_name: "Bash", tool_input: { command } });
  const file = "/tmp/claude-1000/-p/9fa0/tasks/ade697bc91eb6e32c.output";
  assert.match(
    refusal(bash(`f=${file}; for i in $(seq 1 55); do [ -s $f ] && break; sleep 10; done`), []),
    /do not wait on a task's output file/,
  );
  assert.equal(refusal(bash(`cat ${file}`), []), null);
});

test("once routed, a new build written before its design lead is started is told once, and never refused", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "gate-"));
  mkdirSync(path.join(root, ".pomeranian"));
  const briefFile = path.join(root, ".pomeranian", "BRIEF.md");
  const routed = use("Bash", { command: `node scripts/route.mjs ${briefFile}` });
  const made = use("Write", { file_path: briefFile, content: "- **Asked:** a page" });
  const page = { tool_name: "Write", tool_input: { file_path: path.join(root, "index.html") } };
  // No lead installed, so no lead brief written: nobody to start.
  assert.equal(note(page, [made, routed]), null);
  writeFileSync(path.join(root, ".pomeranian", "lead.md"), "You are the design lead");
  assert.match(
    note(page, [made, routed]) ?? "",
    /^Pomeranian: the look comes from its commissioned design lead, and no design lead has been commissioned: .*THE LOOK/,
  );
  assert.equal(refusal(page, [made, routed]), null);
  const lead = use("Agent", {
    subagent_type: "pomeranian:pomeranian-lead-impeccable",
    prompt: `Read ${root}/.pomeranian/lead.md and do what it says.`,
  });
  assert.equal(note(page, [made, routed, lead]), null);
  assert.equal(note(page, [made, routed, told(`${LEAD_FIRST}, and`)]), null);
});
test("an existing product improved through improve.mjs is not told to route a brief", () => {
  const improving = use("Bash", { command: "node /x/skills/pomeranian/scripts/improve.mjs /p" });
  const skill = use("Skill", { skill: "pomeranian:pomeranian" });
  assert.match(note(write, [skill]) ?? "", /routed brief/);
  assert.equal(note(write, [skill, improving]), null);
});

test("a redesign edited before its lead is commissioned is told once; a fix and a commissioned lead are let be", async () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "gate-"));
  mkdirSync(path.join(root, ".pomeranian"));
  writeFileSync(path.join(root, "index.html"), "<p>page</p>");
  writeFileSync(path.join(root, ".pomeranian", "decisions.md"), "Scope: redesign\n");
  const started = use("Bash", { command: `node /x/skills/pomeranian/scripts/improve.mjs ${root}` });
  const edit = { tool_name: "Edit", tool_input: { file_path: path.join(root, "styles.css") } };
  assert.match(
    note(edit, [started]) ?? "",
    /no design lead has been commissioned: start the design lead agent .*improve\.mjs .* --lead prints it/,
  );
  const planned = use("Skill", { skill: "impeccable", args: "shape a direction, no code" });
  assert.match(note(edit, [started, planned]) ?? "", /impeccable was asked only for a plan/);
  assert.equal(note(edit, [started, told(`${LEAD_FIRST}, and`)]), null);
  assert.equal(note({ tool_name: "Write", tool_input: { file_path: path.join(root, "PRODUCT.md") } }, [started]), null);
  assert.equal(note(edit, [started, use("Skill", { skill: "impeccable", args: "Redesign it for the people in PRODUCT.md." })]), null);
  writeFileSync(path.join(root, ".pomeranian", "decisions.md"), "- **Scope:** fix\n");
  assert.equal(note(edit, [started]), null);
});
