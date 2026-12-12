import assert from "node:assert/strict";
import { test } from "node:test";
import { JUDGES, refusal, ROUTE_FIRST } from "../start-gate.mjs";

const use = (name, input) => JSON.stringify({ message: { content: [{ type: "tool_use", id: String(Math.random()), name, input }] } });
const brief = use("Write", { file_path: "/p/BRIEF.md", content: "- **Asked:** a page" });
const judge = use("Agent", { subagent_type: "pomeranian:pomeranian-judge", prompt: "judge" });
const write = { tool_name: "Write", tool_input: { file_path: "/p/index.html" } };
const start = { tool_name: "Agent", tool_input: { subagent_type: "pomeranian:pomeranian-judge" } };

test("a build written before its brief is routed is refused once, with the command", () => {
  assert.match(refusal(write, [brief]), /^Pomeranian: route the brief before building: node .*route\.mjs \/p\/BRIEF\.md/);
  assert.equal(refusal(write, [brief, JSON.stringify({ message: { content: [{ type: "tool_result", content: ROUTE_FIRST }] } })]), null);
  assert.equal(refusal(write, [brief, use("Bash", { command: "node scripts/route.mjs /p/BRIEF.md" })]), null);
});

test("a session with no brief, the brief itself and the run's own notes are never refused", () => {
  assert.equal(refusal(write, [use("Bash", { command: "ls" })]), null);
  assert.equal(refusal({ tool_name: "Edit", tool_input: { file_path: "/p/BRIEF.md" } }, [brief]), null);
  assert.equal(refusal({ tool_name: "Write", tool_input: { file_path: "/p/.pomeranian/context.md" } }, [brief]), null);
});

test("a build gets a fixed number of judges, twice as many on a thorough brief; other agents are never counted", () => {
  const two = [brief, judge, judge];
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
  assert.match(refusal(write, [skill]), /write the brief .* then node .*route\.mjs \.pomeranian\/BRIEF\.md/);
  assert.equal(refusal(write, [use("Skill", { skill: "pomeranian:pomeranian-review" })]), null);
});

test("a judge started in the background is refused: its report is the call's answer", () => {
  const background = { tool_name: "Agent", tool_input: { subagent_type: "pomeranian:pomeranian-judge", run_in_background: true } };
  assert.match(refusal(background, [brief]), /start the judge in the foreground/);
});

test("a build written or measured from the shell before routing is refused as one written with a tool is", () => {
  const bash = (command) => ({ tool_name: "Bash", tool_input: { command } });
  assert.match(refusal(bash("cat > style.css <<'EOF'\nbody{}\nEOF"), [brief]), /route the brief before building/);
  assert.match(refusal(bash("node scripts/measure.mjs http://127.0.0.1:8000/ --steps walk.mjs"), [brief]), /route the brief/);
  for (const other of [
    "ls -la",
    "cat > BRIEF.md <<'EOF'\nx\nEOF",
    "npm pack @fontsource/inter",
    "node scripts/measure.mjs --help",
    "cat style.css",
  ])
    assert.equal(refusal(bash(other), [brief]), null, other);
});
