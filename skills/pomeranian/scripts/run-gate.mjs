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

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const HOLDS = 2;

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

/** Why this run may not stop yet, or null. */
export function held(runs) {
  // Routing a brief, or writing one, starts a run.
  const routedAt = runs.findLastIndex((r) => r.brief || /\broute\.mjs\s+(?!--effects)[^\s|;&]/.test(r.command));
  if (routedAt < 0) return null;
  const measuredAt = runs.findLastIndex((r, i) => i > routedAt && /\bmeasure\.mjs\b/.test(r.command));
  if (measuredAt < 0) return null;
  const brief = runs[routedAt].brief ?? runs[routedAt].command.match(/route\.mjs\s+("[^"]+"|'[^']+'|\S+)/)?.[1] ?? "<brief>";
  const checks = runs.slice(measuredAt + 1).filter((r) => /\bresult-check\.mjs\b/.test(r.command) && /--brief\b/.test(r.command));
  if (checks.some((r) => /^result: valid\b/m.test(r.output))) return null;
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

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  const file = input.agent_transcript_path || input.transcript_path;
  if (!file || !existsSync(file)) return;
  const reason = held(commands(readFileSync(file, "utf8").split("\n")));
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
