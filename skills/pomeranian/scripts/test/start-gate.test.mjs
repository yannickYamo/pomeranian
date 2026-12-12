import assert from "node:assert/strict";
import { test } from "node:test";
import { contextOf, DIRECTION_FIRST, HAND_OVER, JUDGES, refusal, ROUTE_FIRST } from "../start-gate.mjs";

const use = (name, input) => JSON.stringify({ message: { content: [{ type: "tool_use", id: String(Math.random()), name, input }] } });
const brief = use("Write", { file_path: "/p/BRIEF.md", content: "- **Asked:** a page" });
const judging = () => use("Agent", { subagent_type: "pomeranian:pomeranian-judge", prompt: "judge" });
const judge = judging();
const write = { tool_name: "Write", tool_input: { file_path: "/p/index.html" } };
const start = { tool_name: "Agent", tool_input: { subagent_type: "pomeranian:pomeranian-judge" } };

test("a build written before its brief is routed is refused once, with the command", () => {
  assert.match(refusal(write, [brief]), /^Pomeranian: route the brief before building: node .*route\.mjs \/p\/BRIEF\.md/);
  assert.equal(refusal(write, [brief, JSON.stringify({ message: { content: [{ type: "tool_result", content: ROUTE_FIRST }] } })]), null);
  assert.doesNotMatch(refusal(write, [brief, use("Bash", { command: "node scripts/route.mjs /p/BRIEF.md" })]) ?? "", /route the brief/);
});

test("a session with no brief, the brief itself and the run's own notes are never refused", () => {
  assert.equal(refusal(write, [use("Bash", { command: "ls" })]), null);
  assert.equal(refusal({ tool_name: "Edit", tool_input: { file_path: "/p/BRIEF.md" } }, [brief]), null);
  assert.equal(refusal({ tool_name: "Write", tool_input: { file_path: "/p/.pomeranian/context.md" } }, [brief]), null);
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

test("once routed, a build written before a direction tool was called is refused once", () => {
  const routed = use("Bash", { command: "node scripts/route.mjs /p/BRIEF.md" });
  assert.match(
    refusal(write, [brief, routed]),
    /^Pomeranian: the look comes from the routed direction tool, not from a build written by hand/,
  );
  assert.equal(refusal(write, [brief, routed, use("Skill", { skill: "impeccable", args: "shape" })]), null);
  assert.equal(
    refusal(write, [brief, routed, JSON.stringify({ message: { content: [{ type: "tool_result", content: DIRECTION_FIRST }] } })]),
    null,
  );
});

test("a conductor whose conversation has grown past the budget is told once to hand the build to a fresh builder", () => {
  const turn = (tokens) =>
    JSON.stringify({ message: { usage: { input_tokens: 10, cache_read_input_tokens: tokens, cache_creation_input_tokens: 0 } } });
  const routed = [brief, use("Bash", { command: "node scripts/route.mjs /p/BRIEF.md" }), use("Skill", { skill: "impeccable" })];
  assert.equal(refusal(write, [...routed, turn(60_000)]), null);
  assert.match(refusal(write, [...routed, turn(130_000)]), /^Pomeranian: this conversation now carries 130k tokens.*pomeranian-builder/);
  assert.equal(refusal({ ...write, agent_id: "a1" }, [...routed, turn(130_000)]), null);
  assert.equal(
    refusal(write, [...routed, turn(130_000), JSON.stringify({ message: { content: [{ type: "tool_result", content: HAND_OVER }] } })]),
    null,
  );
  assert.equal(contextOf([turn(5), "not json", turn(42_000)]), 42_010);
});
