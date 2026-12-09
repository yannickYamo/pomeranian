// pomeranian: what a session's agents actually did, read from their transcripts (never from
// their own report). Used by the run gate (scripts/run-gate.mjs) and scripts/tool-use.mjs.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { lastSteps } from "./review-card.mjs";

const SCRIPTS = [
  "route.mjs",
  "measure.mjs",
  "result-check.mjs",
  "trace.mjs",
  "tune.mjs",
  "impeccable detect",
  "inspect.mjs",
  "lint.mjs",
  "draw.mjs",
];

function* toolUses(lines) {
  for (const line of lines) {
    if (!line.includes('"tool_use"')) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    for (const part of entry.message?.content ?? []) if (part?.type === "tool_use") yield part;
  }
}

/**
 * The skills loaded, each as its name and, with a command, "name command": the Skill tool
 * (its args' first word is the command), a SKILL.md read, or a skill's reference/<command>.md read.
 */
export function skillsUsed(lines) {
  const used = new Set();
  for (const part of toolUses(lines)) {
    if (part.name === "Skill" && part.input?.skill) {
      const name = String(part.input.skill).split(":").pop();
      used.add(name);
      const command = String(part.input.args ?? "")
        .trim()
        .split(/\s+/)[0];
      if (command) used.add(`${name} ${command.replace(/^\//, "")}`);
    }
    const file = part.name === "Read" ? String(part.input?.file_path ?? "") : "";
    const skill = file.match(/\/([^/]+)\/SKILL\.md$/);
    if (skill) used.add(skill[1]);
    const ref = file.match(/\/skills\/([^/]+)\/reference\/([\w-]+)\.md$/);
    if (ref) used.add(ref[1]).add(`${ref[1]} ${ref[2]}`);
  }
  return used;
}

/** Every transcript of the session a transcript belongs to: the main one and each subagent's. */
export function sessionFiles(file) {
  const inSub = path.basename(path.dirname(file)) === "subagents";
  const main = inSub
    ? path.join(path.dirname(path.dirname(path.dirname(file))), `${path.basename(path.dirname(path.dirname(file)))}.jsonl`)
    : file;
  const dir = main.replace(/\.jsonl$/, "/subagents");
  const files = [main];
  try {
    files.push(
      ...readdirSync(dir)
        .filter((f) => f.endsWith(".jsonl"))
        .map((f) => path.join(dir, f)),
    );
  } catch {
    // no subagents
  }
  return files.filter((f) => existsSync(f));
}

/** One transcript's tool use: skills with their commands, agents, scripts, tokens. */
export function toolUse(lines) {
  const skills = {};
  const agents = {};
  const scripts = {};
  let calls = 0;
  for (const part of toolUses(lines)) {
    calls++;
    if (part.name === "Skill") {
      const key = `${String(part.input?.skill).split(":").pop()} ${
        String(part.input?.args ?? "")
          .trim()
          .split(/\s+/)[0]
      }`.trim();
      skills[key] = (skills[key] ?? 0) + 1;
    }
    if (part.name === "Agent" || part.name === "Task") {
      const kind = String(part.input?.subagent_type ?? "general-purpose");
      agents[kind] = (agents[kind] ?? 0) + 1;
    }
    if (part.name === "Bash") for (const s of SCRIPTS) if (String(part.input?.command).includes(s)) scripts[s] = (scripts[s] ?? 0) + 1;
  }
  const seen = new Set();
  const tokens = { input: 0, output: 0, cache_read: 0, cache_write: 0 };
  const models = new Set();
  for (const line of lines) {
    if (!line.includes('"usage"')) continue;
    let m;
    try {
      m = JSON.parse(line).message;
    } catch {
      continue;
    }
    if (!m?.usage || seen.has(m.id)) continue;
    seen.add(m.id);
    if (m.model) models.add(m.model);
    tokens.input += m.usage.input_tokens ?? 0;
    tokens.output += m.usage.output_tokens ?? 0;
    tokens.cache_read += m.usage.cache_read_input_tokens ?? 0;
    tokens.cache_write += m.usage.cache_creation_input_tokens ?? 0;
  }
  return { calls, skills, read: [...skillsUsed(lines)].filter((s) => !s.includes(" ")), agents, scripts, tokens, models: [...models] };
}

// The skill each review step is done by (skills/pomeranian-review/references/full-pass.md).
const STEP_SKILL = {
  layout: ["impeccable layout"],
  type: ["impeccable typeset"],
  critique: ["impeccable critique"],
  polish: ["impeccable polish"],
  finish: ["make-interfaces-feel-better"],
  motion: ["review-animations"],
};

/** The skills a result's ledger and review trace say ran, held to what is installed. */
export function claimed(result, resultFile, installed) {
  const need = [];
  for (const t of result.tools ?? []) if (t.ran && installed(String(t.tool))) need.push({ skill: String(t.tool), why: "the ledger" });
  const review = result.receipts?.review;
  if (review) {
    const trace = path.resolve(path.dirname(resultFile), "..", review);
    for (const [step, data] of lastSteps(existsSync(trace) ? trace : path.resolve(review))) {
      // A step may be skipped only when its tool is not installed: then it needs nothing.
      if (!STEP_SKILL[step]) continue;
      const skills = [...STEP_SKILL[step]];
      if (step === "critique" && /taste/i.test(String(data.tool))) skills.push("design-taste-frontend");
      for (const s of skills) if (installed(s.split(" ")[0])) need.push({ skill: s, why: `review step ${step}` });
    }
  }
  return need;
}

/** The claims no agent in the session made true. */
export function unrun(need, used) {
  return need.filter((n) => !used.has(n.skill));
}

export function readLines(file) {
  return readFileSync(file, "utf8").split("\n");
}
