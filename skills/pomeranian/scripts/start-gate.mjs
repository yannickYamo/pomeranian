#!/usr/bin/env node
// Pomeranian's start gate, a PreToolUse hook on Write, Edit, Bash and Agent.
//
// - A build is judged by a fixed number of fresh judges. A further judge is refused: the
//   hand-over carries the last verdict, and another round is the owner's call. So are a judge
//   started in the background and a loop that waits on a task's output file.
// - A build written before its brief is routed, or before the routed direction tool was
//   called, is told so once. The call goes through: refusing a write throws its content away,
//   and the content costs more than the note.
//
// Usage (hooks/hooks.json): node start-gate.mjs   with the hook's JSON on stdin.
// Exit 2 with the reason on stderr refuses the call. A note is printed as the hook's
// additionalContext, which Claude Code shows the model beside the call's result.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { isMain } from "./measure/main.mjs";
import { readLines } from "./measure/tool-use.mjs";
import { commands } from "./run-gate.mjs";
import { callsOf, commissionOf } from "./measure/commission.mjs";
import { improving, scopeOf } from "./improve.mjs";
import { located, onDisk } from "./measure/serve.mjs";

export const ROUTE_FIRST = "Pomeranian: a build starts from its routed brief";
/** Fresh judges a build gets: one, and one more after a fix; twice that when the brief asks for a thorough run. */
export const JUDGES = { standard: 2, thorough: 4 };
// A loop that waits on a background task's output file: the file stays empty until the task ends.
const POLLS = /\b(for|while|until)\b[\s\S]*\/tasks\/[\w-]+\.output|\/tasks\/[\w-]+\.output[\s\S]*\b(for|while|until)\b/;
const ROUTED = /\broute\.mjs\s+(?!--(?:effects|tool|table|help)\b)[^\s|;&]/;
const BRIEF = /brief[^/]*\.md$/i;
// An existing product improved through improve.mjs has its steps from that command: no brief is routed.
const IMPROVES = /\bimprove\.mjs\b/;
export const LEAD_FIRST = "Pomeranian: a redesign's look comes from its commissioned design lead";
// A shell command that builds or measures: a front-end file written by a redirect, or the measure run on an address.
const BUILDS = />\s*["']?[^\s"'|;&<>]+\.(html?|css|jsx?|tsx?|vue|svelte)\b|\bmeasure\.mjs\s+["']?https?:/i;

/** How many judges this session has started, the call being asked about (`current`, its id) left out. */
export function judgesStarted(lines, current) {
  const ids = new Set();
  for (const line of lines) {
    if (!line.includes("pomeranian-judge")) continue;
    try {
      for (const part of JSON.parse(line).message?.content ?? [])
        if (part.type === "tool_use" && part.id !== current && /pomeranian-judge$/.test(String(part.input?.subagent_type ?? "")))
          ids.add(part.id);
    } catch {
      // not a transcript line
    }
  }
  // A transcript may hold one call on several lines, and may already hold the call being asked about.
  return ids.size;
}

/** True when the session loaded the Pomeranian skill: a run has begun, with or without a brief yet. */
export function skillLoaded(lines) {
  return lines.some((line) => {
    if (!line.includes('"Skill"')) return false;
    try {
      return (JSON.parse(line).message?.content ?? []).some(
        (part) => part.type === "tool_use" && part.name === "Skill" && /(^|:)pomeranian$/.test(String(part.input?.skill ?? "")),
      );
    } catch {
      return false;
    }
  });
}

export const DIRECTION_FIRST = "Pomeranian: the look comes from the routed direction tool";
const DIRECTION = /(^|:)(impeccable|design-taste-frontend)$/;

/** True when the session has loaded a direction tool's skill. */
function directionDealt(lines) {
  return lines.some((line) => {
    if (!line.includes('"Skill"')) return false;
    try {
      return (JSON.parse(line).message?.content ?? []).some(
        (part) => part.type === "tool_use" && part.name === "Skill" && DIRECTION.test(String(part.input?.skill ?? "")),
      );
    } catch {
      return false;
    }
  });
}

/** Why this call is refused, or null: a judge past the cap or in the background, a loop that polls. */
export function refusal(input, lines, briefText = () => "") {
  const call = input.tool_input ?? {};
  if (/^(Agent|Task)$/.test(input.tool_name)) {
    if (!/pomeranian-judge$/.test(String(call.subagent_type ?? ""))) return null;
    // A judge in the background is waited for by polling a file.
    if (call.run_in_background)
      return "Pomeranian: start the judge in the foreground (no run_in_background). Its report is this call's answer, or comes by itself when the judge ends: nothing to poll.";
    const brief = commands(lines).findLast((run) => run.brief)?.brief;
    const most = /effort\W+thorough\b/i.test(brief ? briefText(brief) : "") ? JUDGES.thorough : JUDGES.standard;
    if (judgesStarted(lines, input.tool_use_id) < most) return null;
    return `Pomeranian: ${most} judges have judged this build, which is all a run gets. Hand over now with the last verdict and what is still open (not yet is a valid result): another round is the owner's call.`;
  }
  if (input.tool_name === "Bash" && POLLS.test(String(call.command ?? "")))
    return "Pomeranian: do not wait on a task's output file in a loop: it stays empty until the task ends. An agent's report comes to you by itself when it finishes. Go on with work that does not need it, or end the turn here.";
  return null;
}

/**
 * What a call that writes or measures the build is told, once each, while it goes through:
 * its brief is not routed yet, or the routed direction tool was not called. Null otherwise.
 */
export function note(input, lines) {
  const call = input.tool_input ?? {};
  // The brief itself and the run's own notes are written before routing; the build is not.
  const file = String(call.file_path ?? "");
  if (input.tool_name === "Bash") {
    if (!BUILDS.test(String(call.command ?? ""))) return null;
  } else if (!/^(Write|Edit)$/.test(input.tool_name) || BRIEF.test(file) || file.includes(`${path.sep}.pomeranian${path.sep}`)) return null;
  const runs = commands(lines);
  if (runs.some((run) => IMPROVES.test(run.command))) return improveNote(input, lines, file);
  const brief = runs.findLast((run) => run.brief)?.brief;
  if (!brief && !skillLoaded(lines)) return null;
  const said = (text) => lines.some((line) => line.includes(text));
  if (runs.some((run) => ROUTED.test(run.command))) {
    if (directionDealt(lines) || said(DIRECTION_FIRST)) return null;
    return `${DIRECTION_FIRST}, and none has been called yet in this session. The Skill tool with the tool route.mjs lists under "directions" (impeccable; on a public page design-taste-frontend too) deals it; the review at the end runs the same tools. Said once; this call went through.`;
  }
  if (said(ROUTE_FIRST)) return null;
  const how = brief
    ? `node <pomeranian>/skills/pomeranian/scripts/route.mjs ${brief}`
    : "the brief (assets/BRIEF.md is its shape) goes to .pomeranian/BRIEF.md, then node <pomeranian>/skills/pomeranian/scripts/route.mjs .pomeranian/BRIEF.md";
  return `${ROUTE_FIRST}, and this one is not routed yet: ${how}\nIt names the house to build on, the tools for each part and what ends the run, so nothing is run afterwards only to fill the record. Said once; this call went through.`;
}

/**
 * An improve run's note, once: a redesign's product is being changed and no design lead has
 * been given the whole assignment yet. A fix, the run's notes and PRODUCT.md are let be.
 */
export function improveNote(input, lines, file) {
  if (/\.md$/i.test(file) || lines.some((line) => line.includes(LEAD_FIRST))) return null;
  const target = improving(lines);
  if (!target) return null;
  const named = path.resolve(input.cwd ?? ".", target);
  const project = onDisk(named) ? located(named).root : path.resolve(input.cwd ?? ".");
  if (!existsSync(path.join(project, ".pomeranian", "decisions.md")) || scopeOf(project) === "fix") return null;
  const found = commissionOf(callsOf(lines));
  if (found.kind === "commission") return null;
  const asked =
    found.kind === "none"
      ? "no design lead has been commissioned"
      : `${found.lead} was asked only for a ${found.kind === "planning" ? "plan" : found.kind}`;
  return `${LEAD_FIRST}, and ${asked}: node <pomeranian>/skills/pomeranian/scripts/improve.mjs ${target} prints the steps: start the design lead agent they name. A fix says "Scope: fix" in the decisions and goes on. Said once; this call went through.`;
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  // Most shell commands neither build nor measure: those are let through before anything is read.
  const command = String(input.tool_input?.command ?? "");
  if (input.tool_name === "Bash" && !BUILDS.test(command) && !POLLS.test(command)) return;
  const file = input.transcript_path;
  if (!file || !existsSync(file)) return;
  const read = (brief) => {
    try {
      return readFileSync(path.resolve(input.cwd ?? ".", brief), "utf8");
    } catch {
      return "";
    }
  };
  const lines = readLines(file);
  const reason = refusal(input, lines, read);
  if (reason) {
    console.error(reason);
    process.exitCode = 2;
    return;
  }
  const said = note(input, lines);
  if (said) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: said } }));
}

if (isMain(import.meta.url)) main();
