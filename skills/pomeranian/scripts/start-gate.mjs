#!/usr/bin/env node
// Pomeranian's start gate, a PreToolUse hook on Write, Edit, Bash and Agent. Two things a guide
// can only ask for are kept here, where they cost nothing to follow:
//
// - A brief is routed before the build is written. Routing at the end means the tools it
//   names are run afterwards to fill a record, which costs more than the build. Said once.
// - A build is judged by a fixed number of fresh judges. A further judge is refused: the
//   hand-over carries the last verdict, and another round is the owner's call.
//
// Usage (hooks/hooks.json): node start-gate.mjs   with the hook's JSON on stdin.
// Exit 2 with the reason on stderr refuses the call; anything else lets it through.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { isMain } from "./measure/main.mjs";
import { readLines } from "./measure/tool-use.mjs";
import { commands } from "./run-gate.mjs";

export const HAND_OVER = "Pomeranian: this conversation now carries";
/** Past this many tokens carried per turn, the conductor is told once to hand the build to a fresh builder. */
export const CONTEXT_HIGH = 100_000;
export const ROUTE_FIRST = "Pomeranian: route the brief before building";
/** Fresh judges a build gets: one, and one more after a fix; twice that when the brief asks for a thorough run. */
export const JUDGES = { standard: 2, thorough: 4 };
// A loop that waits on a background task's output file: the file stays empty until the task ends.
const POLLS = /\b(for|while|until)\b[\s\S]*\/tasks\/[\w-]+\.output|\/tasks\/[\w-]+\.output[\s\S]*\b(for|while|until)\b/;
const ROUTED = /\broute\.mjs\s+(?!--(?:effects|tool|table|help)\b)[^\s|;&]/;
const BRIEF = /brief[^/]*\.md$/i;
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

/** Why this call is refused, or null. `briefText(file)` reads the session's brief. */
export function refusal(input, lines, briefText = () => "") {
  const runs = commands(lines);
  const brief = runs.findLast((run) => run.brief)?.brief;
  const call = input.tool_input ?? {};
  if (/^(Agent|Task)$/.test(input.tool_name)) {
    if (!/pomeranian-judge$/.test(String(call.subagent_type ?? ""))) return null;
    // A judge in the background is waited for by polling a file, which has cost more minutes than the build.
    if (call.run_in_background)
      return "Pomeranian: start the judge in the foreground (no run_in_background). Its report is this call's answer: nothing to poll, nothing to wait on.";
    const most = /effort\W+thorough\b/i.test(brief ? briefText(brief) : "") ? JUDGES.thorough : JUDGES.standard;
    if (judgesStarted(lines, input.tool_use_id) < most) return null;
    return `Pomeranian: ${most} judges have judged this build, which is all a run gets. Hand over now with the last verdict and what is still open (not yet is a valid result): another round is the owner's call.`;
  }
  if (input.tool_name === "Bash" && POLLS.test(String(call.command ?? "")))
    return "Pomeranian: do not wait on a task's output file in a loop: it stays empty until the task ends, and that wait has cost more minutes than the build. An agent's report comes to you by itself when it finishes. Go on with work that does not need it, or end the turn's work here.";
  // The brief itself and the run's own notes are written before routing; the build is not.
  const file = String(call.file_path ?? "");
  if (
    input.tool_name === "Bash"
      ? !BUILDS.test(String(call.command ?? ""))
      : BRIEF.test(file) || file.includes(`${path.sep}.pomeranian${path.sep}`)
  )
    return null;
  if (!brief && !skillLoaded(lines)) return null;
  return outOfOrder(runs, lines, brief) ?? tooHeavy(input, lines);
}

/** A build written before its brief was routed, or before a direction tool was called: said once each. */
function outOfOrder(runs, lines, brief) {
  if (runs.some((run) => ROUTED.test(run.command))) {
    // Routed: the build then starts from the direction its tool deals, never from a look made by hand.
    if (directionDealt(lines) || lines.some((line) => line.includes(DIRECTION_FIRST))) return null;
    return `${DIRECTION_FIRST}, not from a build written by hand. Call the Skill tool with the tool route.mjs lists under "directions" (impeccable; on a public page design-taste-frontend too) and build from what it deals; the review at the end runs the same tools. Said once: the next write goes through.`;
  }
  if (lines.some((line) => line.includes(ROUTE_FIRST))) return null;
  const how = brief
    ? `node <pomeranian>/skills/pomeranian/scripts/route.mjs ${brief}`
    : "write the brief (assets/BRIEF.md is its shape) to .pomeranian/BRIEF.md, then node <pomeranian>/skills/pomeranian/scripts/route.mjs .pomeranian/BRIEF.md";
  return `${ROUTE_FIRST}: ${how}\nIt names the house to build on, the tools for each part and what ends the run, so nothing is run afterwards only to fill the record. Said once: the next write goes through.`;
}

/** Tokens the conversation carried into its last turn: what every further turn pays again. */
export function contextOf(lines) {
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].includes('"usage"')) continue;
    try {
      const u = JSON.parse(lines[i]).message?.usage;
      if (u) return (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
    } catch {
      // not a transcript line
    }
  }
  return 0;
}

/**
 * The conductor's own conversation grown past the budget while it is still writing the
 * build: the cost of a run is its turns times what each carries, so the rest goes to a
 * fresh builder with a short hand-over. Said once, to the main thread only.
 */
function tooHeavy(input, lines) {
  if (input.agent_id || input.agent_transcript_path || lines.some((line) => line.includes(HAND_OVER))) return null;
  const carried = contextOf(lines);
  if (carried < CONTEXT_HIGH) return null;
  return `${HAND_OVER} ${Math.round(carried / 1000)}k tokens, and every further turn pays for all of them again. Hand the rest of the build to a fresh agent: write .pomeranian/handover.md (under 1,500 tokens: the direction in five lines, what is built with its file map, what is left, how to serve and measure it), start the pomeranian-builder agent on that file and go on from its report. Said once: the next write goes through.`;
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
  const reason = refusal(input, readLines(file), read);
  if (!reason) return;
  console.error(reason);
  process.exitCode = 2;
}

if (isMain(import.meta.url)) main();
