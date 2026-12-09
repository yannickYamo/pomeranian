#!/usr/bin/env node
// pomeranian: the trace of the end-of-build review, one JSON line per step, and its card.
//
//   node trace.mjs add <projectDir> <runId> review_step '<json>'
//   node trace.mjs card <projectDir> <runId> [screen|component]
//
// `add` appends {ts, run, stage, agent, event, status, data} to
// <projectDir>/.pomeranian/runs/<runId>.jsonl. The JSON may name `stage`, `agent` and
// `status` (completed by default); everything else in it is the event's data. A step that
// timed out is status unknown: it may have done its work. An event or status not listed
// below is refused with exit code 2. A review_step carries
// {step, tool, findings, fixed, left: [..]} for one step of the review, or
// {step, tool, skipped: "<why>"} when it could not run.
//
// `card` prints the review, one mark per step, and exits 1 until every required step has
// run (a new or redesigned screen needs them all, the default; a change to one component
// needs scan, finish and verdict, the rest showing only if they ran): ✓ ran, everything
// found fixed; ~ ran, some left to the owner (named); ? skipped, with why, the owner's to
// judge; ✗ never ran.

import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { lastSteps, REVIEW_STEPS, reviewCard } from "./measure/review-card.mjs";

const EVENTS = new Set(["review_step"]);
const STATUSES = new Set(["completed", "failed", "partial", "stale", "unknown"]);
const USAGE =
  "usage: node trace.mjs add <projectDir> <runId> review_step '<json>'\n       node trace.mjs card <projectDir> <runId> [screen|component]";

class Refused extends Error {}

const runFile = (projectDir, runId) => {
  if (!/^[\w-][\w.-]*$/.test(runId ?? "")) throw new Refused(`run id "${runId}" must be letters, digits, dots, dashes or underscores`);
  return path.join(projectDir, ".pomeranian", "runs", `${runId}.jsonl`);
};

function checkReviewStep(data) {
  if (!REVIEW_STEPS.has(data.step)) throw new Refused(`a review_step names one of: ${[...REVIEW_STEPS].join(", ")}`);
  if (!data.tool) throw new Refused("a review_step names the tool that ran it");
  const count = (n) => Number.isInteger(n) && n >= 0;
  if (typeof data.skipped === "string") {
    if (!data.skipped.trim()) throw new Refused("a skipped review_step says why");
  } else if (!count(data.findings) || !count(data.fixed) || data.fixed > data.findings)
    throw new Refused("a review_step carries findings and fixed (whole numbers, fixed no more than found), or skipped with why");
  else if (data.fixed < data.findings && !(Array.isArray(data.left) && data.left.length))
    throw new Refused("a review_step that leaves findings open names them in left");
  if (data.left !== undefined && !Array.isArray(data.left)) throw new Refused("a review_step's left is a list");
}

function add(projectDir, runId, event, json = "{}") {
  if (!projectDir) throw new Refused(USAGE);
  const file = runFile(projectDir, runId);
  if (!EVENTS.has(event)) throw new Refused(`unknown event "${event}"; one of: ${[...EVENTS].join(", ")}`);
  let fields;
  try {
    fields = JSON.parse(json);
  } catch (error) {
    throw new Refused(`the event's JSON does not parse: ${error.message}`);
  }
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) throw new Refused("the event's JSON must be an object");
  const { stage = null, agent = null, status = "completed", ...data } = fields;
  if (!STATUSES.has(status)) throw new Refused(`unknown status "${status}"; one of: ${[...STATUSES].join(", ")}`);
  checkReviewStep(data);
  mkdirSync(path.dirname(file), { recursive: true });
  const line = { ts: new Date().toISOString(), run: runId, stage, agent, event, status, data };
  appendFileSync(file, `${JSON.stringify(line)}\n`);
}

function card(projectDir, runId, scope = "screen") {
  if (scope !== "screen" && scope !== "component") throw new Refused(`a review's scope is screen or component, not "${scope}"`);
  if (!projectDir || !runId) throw new Refused(USAGE);
  const file = runFile(projectDir, runId);
  if (!existsSync(file)) throw new Refused(`no trace for run "${runId}"`);
  const { lines, open, skipped } = reviewCard(lastSteps(file), scope);
  console.log(`pomeranian review, run ${runId} (${scope})`);
  for (const text of lines) console.log(`  ${text}`);
  const done = skipped ? `review done, ${skipped} step(s) skipped: the owner's to judge` : "review done";
  console.log(open ? `review not done: ${open} required step(s) never ran or did not complete` : done);
  if (open) process.exitCode = 1;
}

try {
  const [command, ...args] = process.argv.slice(2);
  if (command === "add") add(...args);
  else if (command === "card") card(...args);
  else throw new Refused(USAGE);
} catch (error) {
  console.error(error.message);
  process.exitCode = error instanceof Refused ? 2 : 1;
}
