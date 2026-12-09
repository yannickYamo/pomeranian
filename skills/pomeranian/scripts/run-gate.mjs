#!/usr/bin/env node
// pomeranian: the run gate, a Claude Code Stop and SubagentStop hook (the plugin's hooks/hooks.json).
//
// An agent that routed a brief (scripts/route.mjs <brief>) or wrote one, then measured its build
// (measure.mjs) is not done until result-check.mjs --brief has said "result: valid" after
// that measure: every routed tool ran with its receipt or is written as skipped with why,
// and the references the brief's path names were read. A "not yet" result is a valid one;
// the gate asks for the record, not for a ship. It reads the agent's own transcript, so it
// holds wherever the agent worked. Any other stop goes through, and after two holds in a
// run the stop goes through with the reason on stderr, so a stuck agent is never trapped.
// A valid result is then held to the session's transcripts: every installed skill its ledger
// says ran must have been invoked (the Skill tool, or its SKILL.md read) by an agent in it.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { toolDirs } from "./measure/routing.mjs";

const HOLDS = 2;

/** The skills an agent loaded: invoked with the Skill tool, or its SKILL.md read. */
export function skillsUsed(lines) {
  const used = new Set();
  for (const line of lines) {
    if (!line.includes('"tool_use"')) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    for (const part of entry.message?.content ?? []) {
      if (part?.type !== "tool_use") continue;
      if (part.name === "Skill" && part.input?.skill) used.add(String(part.input.skill).split(":").pop());
      const read = part.name === "Read" && String(part.input?.file_path ?? "").match(/\/([^/]+)\/SKILL\.md$/);
      if (read) used.add(read[1]);
    }
  }
  return used;
}

/** The agent's shell commands in order, each with its output. */
export function commands(lines) {
  const runs = [];
  const byId = new Map();
  for (const line of lines) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    const content = entry.message?.content;
    if (!Array.isArray(content)) continue;
    for (const part of content) {
      if (part.type === "tool_use" && /^(Write|Edit)$/.test(part.name) && /brief[^/]*\.md$/i.test(part.input?.file_path ?? "")) {
        runs.push({ brief: part.input.file_path, command: "", output: "" });
      } else if (part.type === "tool_use" && part.name === "Bash" && part.input?.command) {
        const run = { command: part.input.command, output: "" };
        byId.set(part.id, run);
        runs.push(run);
      } else if (part.type === "tool_result" && byId.has(part.tool_use_id)) {
        const c = part.content;
        byId.get(part.tool_use_id).output = typeof c === "string" ? c : (c ?? []).map((x) => x.text ?? "").join("\n");
      }
    }
  }
  return runs;
}

/**
 * Why this run may not stop yet, or null. `claimed(command)` names the installed skills the
 * ledger of the result that command checked says ran; `used` the skills loaded in the session.
 */
export function held(runs, used = null, claimed = () => []) {
  // Routing a brief, or writing one, starts a run.
  const routedAt = runs.findLastIndex((r) => r.brief || /\broute\.mjs\s+(?!--effects)[^\s|;&]/.test(r.command));
  if (routedAt < 0) return null;
  const measuredAt = runs.findLastIndex((r, i) => i > routedAt && /\bmeasure\.mjs\b/.test(r.command));
  if (measuredAt < 0) return null;
  const brief = runs[routedAt].brief ?? runs[routedAt].command.match(/route\.mjs\s+("[^"]+"|'[^']+'|\S+)/)?.[1] ?? "<brief>";
  const checks = runs.slice(measuredAt + 1).filter((r) => /\bresult-check\.mjs\b/.test(r.command) && /--brief\b/.test(r.command));
  const passed = checks.findLast((r) => /^result: valid\b/m.test(r.output));
  if (passed) {
    const unrun = used ? claimed(passed.command).filter((tool) => !used.has(tool)) : [];
    if (!unrun.length) return null;
    return [
      `Pomeranian: the result says ${unrun.join(", ")} ran, and no agent in this session invoked ${unrun.length > 1 ? "them" : "it"}.`,
      "A tool runs when its skill is loaded (the Skill tool, or its SKILL.md read and followed) and its own steps are done;",
      "its scripts or a review line naming it are not a run. Run each now on the build, or write it as skipped with why,",
      `then check the result again with --brief ${brief}.`,
    ].join("\n");
  }
  const last = checks.at(-1)?.output.split("\n").filter(Boolean).slice(0, 12).join("\n");
  return [
    `Pomeranian: this run routed or wrote ${brief} and measured its build, and its result has not passed the check.`,
    "Write .pomeranian/result.json (agents/pomeranian.md, the result block): every routed tool in `tools`, ran with its receipt",
    "or skipped with why; `cost.refs_loaded` lists the references read; receipts.review names the review's trace",
    "(skills/pomeranian-review, every step) and receipts.judges a fresh judge's report.",
    `Then run: node <pomeranian>/skills/pomeranian/scripts/result-check.mjs .pomeranian/result.json --brief ${brief}`,
    "and fix what it names, the build or the record, until it says valid. Not yet is a valid result: say it truthfully.",
    ...(last ? ["Its last answer:", last] : []),
  ].join("\n");
}

/** Every transcript of this session: the agent's own, its parent's and every subagent's. */
function sessionLines(file, own) {
  const dir = path.basename(path.dirname(file)) === "subagents" ? path.dirname(file) : file.replace(/\.jsonl$/, "/subagents");
  const files = [path.join(path.dirname(dir), "..", `${path.basename(path.dirname(dir))}.jsonl`)];
  try {
    files.push(
      ...readdirSync(dir)
        .filter((f) => f.endsWith(".jsonl"))
        .map((f) => path.join(dir, f)),
    );
  } catch {
    // no subagents
  }
  const all = [...own];
  for (const f of files) if (f !== file && existsSync(f)) all.push(...readFileSync(f, "utf8").split("\n"));
  return all;
}

/** The installed skills that the result a result-check command read says ran. */
function claimedSkills(command, cwd = process.cwd()) {
  const home = (p) => p.replace(/^~(?=\/|$)/, os.homedir());
  const at = command.match(/result-check\.mjs\s+("[^"]+"|'[^']+'|[^\s-]\S*)/)?.[1]?.replace(/^["']|["']$/g, "");
  const cd = [...command.matchAll(/\bcd\s+("[^"]+"|'[^']+'|[^\s;&|]+)/g)].at(-1)?.[1]?.replace(/^["']|["']$/g, "");
  if (!at) return [];
  const file = path.resolve(home(cd ?? cwd), home(at));
  let result;
  try {
    result = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return [];
  }
  const dirs = toolDirs();
  const installed = (tool) => dirs.some((d) => existsSync(path.join(d, tool, "SKILL.md")));
  return (result.tools ?? []).filter((t) => t.ran && installed(String(t.tool))).map((t) => String(t.tool));
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  const file = input.agent_transcript_path || input.transcript_path;
  if (!file || !existsSync(file)) return;
  const lines = readFileSync(file, "utf8").split("\n");
  const used = skillsUsed(sessionLines(file, lines));
  const reason = held(commands(lines), used, (command) => claimedSkills(command, input.cwd));
  if (!reason) return;
  const tally = path.join(
    os.tmpdir(),
    `pomeranian-gate-${String(input.session_id ?? "x")}-${String(input.agent_id ?? "main")}`.replace(/[^\w.-]/g, "_"),
  );
  const count = existsSync(tally) ? Number(readFileSync(tally, "utf8")) || 0 : 0;
  if (count >= HOLDS) {
    console.error(`${reason}\n(held ${HOLDS} times; letting the stop through)`);
    return;
  }
  writeFileSync(tally, String(count + 1));
  console.log(JSON.stringify({ decision: "block", reason }));
}

if (import.meta.url === `file://${process.argv[1]}`) main();
