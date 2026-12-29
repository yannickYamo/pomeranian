import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { claimed, proven, skillsUsed, toolUse, unrun } from "../measure/tool-use.mjs";

const use = (name, input, id = "m") =>
  JSON.stringify({
    message: { id, model: "m1", usage: { input_tokens: 10, output_tokens: 5 }, content: [{ type: "tool_use", id: name, name, input }] },
  });

test("skills are read from Skill calls with their command and from reference reads", () => {
  const used = skillsUsed([
    use("Skill", { skill: "impeccable", args: "polish the hero" }),
    use("Read", { file_path: "/h/.claude/skills/impeccable/reference/layout.md" }),
    use("Read", { file_path: "/h/.claude/skills/make-interfaces-feel-better/SKILL.md" }),
  ]);
  assert.deepEqual([...used].sort(), ["impeccable", "impeccable layout", "impeccable polish", "make-interfaces-feel-better"]);
});

test("tool use counts calls, agents, scripts and tokens once per message", () => {
  const u = toolUse([
    use("Bash", { command: "node measure.mjs x" }, "a"),
    use("Agent", { subagent_type: "pomeranian:pomeranian-judge" }, "a"),
  ]);
  assert.equal(u.calls, 2);
  assert.deepEqual(u.scripts, { "measure.mjs": 1 });
  assert.deepEqual(u.agents, { "pomeranian:pomeranian-judge": 1 });
  assert.equal(u.tokens.input, 10);
});

test("a review step needs its skill loaded, skipped or not, while the skill is installed", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "tu-"));
  mkdirSync(path.join(dir, ".pomeranian/runs"), { recursive: true });
  const step = (data) => JSON.stringify({ event: "review_step", data, status: "ok" });
  writeFileSync(
    path.join(dir, ".pomeranian/runs/r.jsonl"),
    [
      step({ step: "layout", tool: "impeccable layout" }),
      step({ step: "critique", tool: "Taste critique" }),
      step({ step: "finish", tool: "x", skipped: "none" }),
      step({ step: "polish", tool: "impeccable polish", skipped: "not loaded" }),
    ].join("\n"),
  );
  const result = {
    tools: [
      { tool: "animate", ran: true },
      { tool: "nope", ran: true },
    ],
    receipts: { review: ".pomeranian/runs/r.jsonl" },
  };
  const need = claimed(result, path.join(dir, ".pomeranian/result.json"), (t) => t !== "nope");
  assert.deepEqual(
    need.map((n) => n.skill),
    [
      "animate",
      "nope",
      "impeccable layout",
      "impeccable critique",
      "design-taste-frontend",
      "make-interfaces-feel-better",
      "impeccable polish",
    ],
  );
  assert.deepEqual(
    unrun(need, new Set(["animate", "impeccable", "impeccable layout"])).map((n) => n.skill),
    ["nope", "impeccable critique", "design-taste-frontend", "make-interfaces-feel-better", "impeccable polish"],
  );
});

test("a registry tool is shown by its proof: a package imported, a connected tool called, a command run", () => {
  const need = claimed(
    {
      tools: [
        { tool: "GSAP", ran: true },
        { tool: "image-generator", ran: true },
        { tool: "shadcn", ran: true },
      ],
    },
    "/x/.pomeranian/result.json",
    () => false,
  );
  assert.deepEqual(
    need.map((n) => n.skill),
    ["gsap", "image-generator", "shadcn"],
  );
  const none = { skills: new Set(), tools: [], commands: "", source: "", files: [] };
  assert.equal(unrun(need, none).length, 3);
  const all = {
    ...none,
    source: 'import { gsap } from "gsap";',
    tools: ["mcp__claude_ai_Figma__generate_image"],
    commands: "npx shadcn@4.24.1 add button",
  };
  assert.deepEqual(unrun(need, all), []);
  assert.equal(proven({ packages: ["gsap"] }, { source: "// gsap is great" }), false);
});

test("a tool call whose result is an error proves nothing", () => {
  const call = (id) => JSON.stringify({ message: { content: [{ type: "tool_use", id, name: "Skill", input: { skill: "animate" } }] } });
  const result = (id, is_error) => JSON.stringify({ message: { content: [{ type: "tool_result", tool_use_id: id, is_error }] } });
  assert.ok(skillsUsed([call("a"), result("a", false)]).has("animate"));
  assert.ok(!skillsUsed([call("b"), result("b", true)]).has("animate"));
});

test("a section the routing applies to a skill that ran is a claim, proven by a read of any one of its files", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pomeranian-sections-"));
  mkdirSync(path.join(dir, ".pomeranian"));
  writeFileSync(path.join(dir, ".pomeranian/brief.md"), "- **Register:** public page\n- **Needs:** picture\n");
  const file = path.join(dir, ".pomeranian/result.json");
  const need = claimed({ tools: [{ tool: "design-taste-frontend", ran: true }] }, file, () => true);
  // Whichever layout of the tool this machine has, a routed section in a file of its own is a claim,
  // and one in the skill's own file is not: loading the skill read it.
  const layout = need.find((n) => n.anyOf && n.skill.startsWith("design-taste-frontend "));
  assert.ok(layout);
  assert.ok(!need.some((n) => n.skill === "design-taste-frontend SKILL"));
  assert.ok(unrun([layout], new Set()).length === 1);
  assert.deepEqual(unrun([layout], new Set([layout.skill])), []);
  assert.ok(!claimed({ tools: [{ tool: "design-taste-frontend", ran: false }] }, file, () => true).some((n) => n.anyOf));
});
