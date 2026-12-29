#!/usr/bin/env node
// pomeranian: the run gate, a Claude Code Stop and SubagentStop hook (the plugin's hooks/hooks.json).
//
// An agent that routed a brief (scripts/route.mjs <brief>) or wrote one, then measured its build
// (measure.mjs) is not done until result-check.mjs --brief has said "result: valid" after
// that measure: every required routed tool ran with its receipt or is written as skipped with why,
// and the references the brief's path names were read. A "not yet" result is a valid one;
// the gate asks for the record, not for a ship. It reads the agent's own transcript, so it
// holds wherever the agent worked. Any other stop goes through, and after two holds in a
// run the stop goes through with the reason on stderr, so a stuck agent is never trapped.
// A stop while an agent the session started is still running is a wait, never a hold.
// A valid result is then held to the session's transcripts: every installed skill its ledger
// says ran, and the skill of each review step it records, must have been loaded by an agent
// in it (measure/tool-use.mjs). Each stop also writes .pomeranian/tool-use.json from them.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { costOf, sessionCost } from "./measure/usage.mjs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { projectOf } from "./measure/evidence.mjs";
import { isMain } from "./measure/main.mjs";
import { installedSkill, toolDirs } from "./measure/routing.mjs";
import {
  claimed,
  projectEvidence,
  proofOf,
  readLines,
  sessionEvidence,
  sessionFiles,
  skillsUsed,
  toolUse,
  unrun,
} from "./measure/tool-use.mjs";

export { skillsUsed };

const HOLDS = 2;

// route.mjs run by node on a brief file. Reading the script, finding it (find -name route.mjs
// -path …), asking it for a card, its table or a piece (--effects, --tool, --find) routes
// nothing; the words after --ask, and the brief after --for, are not the brief routed.
const ROUTED =
  /\bnode\s+(?:"[^"]*|'[^']*|[^\s;&|]*)route\.mjs["']?\s+(?!--(?:effects|tool|table|help|find)\b)(?:--(?:ask|for)\s+(?:"[^"]*"|'[^']*'|[^\s|;&]+)\s+|--[\w-]+\s+)*("[^"]+"|'[^']+'|[^\s|;&-][^\s|;&]*)/;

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
        // A brief written from the shell (a heredoc, tee) starts a run as one written with a tool does.
        // Written, not read or named: a redirect or tee whose target is brief.md or <name>-brief.md.
        const written = /(?:(?:^|[\s;&|(])>>?|\btee\s+(?:-a\s+)?)\s*("[^"]*"|'[^']*'|[^\s;&|<>]+)/gi;
        const target = [...run.command.matchAll(written)]
          .map((m) => m[1].replace(/^["']|["']$/g, ""))
          .find((file) => /(^|[/_. -])brief\.md$/i.test(file));
        if (target) run.brief = target;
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
export function held(runs, used = null, claims = () => [], verify = (run) => run.output) {
  // Routing a brief, or writing one, starts a run; measured or not, it ends on a checked result.
  const routedAt = runs.findLastIndex((r) => r.brief || ROUTED.test(r.command));
  if (routedAt < 0) return null;
  const brief = (runs[routedAt].brief ?? runs[routedAt].command.match(ROUTED)?.[1] ?? "<brief>").replace(/^["']|["']$/g, "");
  // Only a check of this brief counts: a result checked against another brief says nothing of this run.
  const named = (command) => (command.match(/--brief[=\s]+("[^"]+"|'[^']+'|\S+)/)?.[1] ?? "").replace(/^["']|["']$/g, "");
  const tail = (file) => path.resolve("/", file).toLowerCase();
  const same = (a, b) => Boolean(a && b) && (tail(a).endsWith(tail(b)) || tail(b).endsWith(tail(a)));
  const checks = runs
    .slice(routedAt + 1)
    .filter(
      (r) => /\bresult-check\.mjs\b/.test(r.command) && (brief === "<brief>" ? /--brief\b/.test(r.command) : same(named(r.command), brief)),
    );
  // The last check is run again here: its printed answer is a claim, the rerun is the fact.
  const last = checks.at(-1);
  const answer = last ? verify(last) : "";
  const passed = last && /^result: valid\b/m.test(answer) ? last : null;
  if (passed) {
    const need = used ? claims(passed.command) : [];
    const ev = used instanceof Set ? { skills: used } : used;
    const missing = used ? unrun(need, { ...ev, ...need.project }) : [];
    if (!missing.length) return null;
    return [
      "Pomeranian: the record says these ran, and nothing in this session or the build shows it:",
      ...missing.map((m) => `- ${m.skill} (${m.why}${m.proof ? `; shown by ${proofText(m.proof)}` : ""})`),
      "A tool is used because it shapes the build, never run now only to fill the record: a tool that did not",
      "shape it comes out of the ledger, its part told truly. One that still should (a library, a check) is used in the",
      "build by its card (route.mjs --tool <id>), and the step that changed is measured again.",
      "A name the registry does not know: record it by its id in assets/tools.json or its skill folder. Scripts, a line naming",
      'a tool, or "skipped" for an installed tool do not count. A tool not really used comes out of the ledger, its part told truly.',
      `Then check the result again with --brief ${brief}.`,
    ].join("\n");
  }
  const said = answer.split("\n").filter(Boolean).slice(0, 12).join("\n");
  return [
    `Pomeranian: this run routed or wrote ${brief}, and its result has not passed the check (measure the build, then check it).`,
    `Run: node <pomeranian>/skills/pomeranian/scripts/result-check.mjs .pomeranian/result.json --draft --brief ${brief}`,
    "It writes the result from the measure's record, the route and the receipts, keeps what you already wrote, and checks it.",
    "Yours to write: the verdict's blockers, open decisions, what you decided and assumed, what is not verified, `coverage`,",
    "and each tool's receipt. Fix what it names, the build or the record, until it says valid. Not yet is a valid result: say it truthfully.",
    ...(said ? ["Its answer, run again by the gate:", said] : []),
  ].join("\n");
}

const proofText = (p) =>
  [
    p.skill && `the Skill call or a read of ${p.skill.replace(" ", "'s ")}`,
    p.packages && `${p.packages.join(" or ")} imported in the build`,
    p.mcp && `a call to the ${p.mcp} tool`,
    p.command && `a command matching ${p.command}`,
    p.source && `"${p.source}" in the source`,
    p.files && `a file matching ${p.files}`,
  ]
    .filter(Boolean)
    .join(", or ");

/** A path argument of a command (the result after result-check.mjs, or --brief's), tried from each folder the command enters, then the session's. */
export function argPath(command, pattern, cwd = process.cwd()) {
  const vars = Object.fromEntries(
    [...command.matchAll(/(?:^|[\s;&(])([A-Za-z_]\w*)=("[^"]*"|'[^']*'|[^\s;&|]+)/g)].map((m) => [m[1], m[2]]),
  );
  const expand = (p) =>
    p
      .replace(/^["']|["']$/g, "")
      .replace(/\$\{?(\w+)\}?/g, (all, v) => (vars[v] ?? all).replace(/^["']|["']$/g, ""))
      .replace(/^~(?=\/|$)/, os.homedir());
  const at = command.match(pattern)?.[1];
  if (!at) return null;
  const dirs = [...command.matchAll(/\bcd\s+("[^"]+"|'[^']+'|[^\s;&|]+)/g)].map((m) => expand(m[1])).reverse();
  const tries = [...dirs, cwd].map((d) => path.resolve(d, expand(at)));
  return tries.find((f) => existsSync(f)) ?? tries[0];
}

export const resultFile = (command, cwd) => argPath(command, /result-check\.mjs\s+("[^"]+"|'[^']+'|[^\s-]\S*)/, cwd);
const briefFile = (command, cwd) => argPath(command, /--brief\s+("[^"]+"|'[^']+'|\S+)/, cwd);

/** The check run again on the files the agent's own check named; its full answer. */

function rerun(command, cwd) {
  const result = resultFile(command, cwd);
  const brief = briefFile(command, cwd);
  if (!result || !brief) return "";
  try {
    return execFileSync(
      process.execPath,
      [path.join(path.dirname(fileURLToPath(import.meta.url)), "result-check.mjs"), result, "--brief", brief],
      // From the project, as the agent's check ran: its receipts are read from there.
      { cwd: projectOf(result), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 8000 },
    );
  } catch (error) {
    return `${error.stdout ?? ""}${error.stderr ?? ""}`;
  }
}

/** The skills the checked result claims ran, each with what claimed it. */
function claimsOf(command, cwd) {
  const file = resultFile(command, cwd);
  let result;
  try {
    result = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return [];
  }
  const dirs = toolDirs();
  const need = claimed(result, file, (tool) => installedSkill(tool, dirs));
  need.project = projectEvidence(path.dirname(path.dirname(file)));
  return need;
}

/** Writes what the session's agents did, from their transcripts, beside the project's record. */
function record(files, cwd, released = null) {
  const dir = path.join(cwd ?? process.cwd(), ".pomeranian");
  if (!existsSync(dir)) return;
  const agents = files.map((f) => ({ transcript: f, ...toolUse(readLines(f)) }));
  let proof = null;
  try {
    const file = path.join(dir, "result.json");
    const dirs = toolDirs();
    if (existsSync(file))
      proof = proofOf(JSON.parse(readFileSync(file, "utf8")), file, files.flatMap(readLines), (tool) => installedSkill(tool, dirs));
  } catch {
    // an unreadable result leaves the proof out
  }
  try {
    writeFileSync(
      path.join(dir, "tool-use.json"),
      `${JSON.stringify({ at: new Date().toISOString(), ...(released && { released_unproven: released }), cost: costSoFar(files), proof, agents }, null, 1)}\n`,
    );
  } catch (error) {
    // The gate never fails on its record, and says so: a result read later would call the tool use unproven.
    console.error(`run-gate: ${path.join(dir, "tool-use.json")} was not written (${error.code ?? error.message})`);
  }
}

/** What the run has cost so far (run-cost.mjs prints the same), or null when it cannot be read. */
function costSoFar(files) {
  try {
    return sessionCost(files.map((f) => costOf(readLines(f))));
  } catch {
    return null;
  }
}

/**
 * True when the main agent stops while an agent it started is still running (the hook's
 * `background_tasks`): its report starts the next turn, so the holds are kept for the end.
 */
export const waiting = (input) =>
  !input.agent_id && !input.agent_transcript_path && (input.background_tasks ?? []).some((task) => task?.type === "subagent");

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  const file = input.agent_transcript_path || input.transcript_path;
  if (!file || !existsSync(file)) return;
  const lines = readLines(file);
  const files = sessionFiles(file);
  record(files, input.cwd);
  if (waiting(input)) return;
  const used = sessionEvidence(files.flatMap((f) => (f === file ? lines : readLines(f))));
  const reason = held(
    commands(lines),
    used,
    (command) => claimsOf(command, input.cwd),
    (run) => rerun(run.command, input.cwd),
  );
  if (!reason) return;
  const tally = path.join(
    os.tmpdir(),
    // Counted per brief: a new brief in the same session starts its own count.
    `pomeranian-gate-${String(input.session_id ?? "x")}-${String(input.agent_id ?? "main")}-${createHash("sha1").update(reason.split("\n")[0]).digest("hex").slice(0, 8)}`.replace(
      /[^\w.-]/g,
      "_",
    ),
  );
  const count = existsSync(tally) ? Number(readFileSync(tally, "utf8")) || 0 : 0;
  if (count >= HOLDS) {
    // Never trapped: the stop goes through, and the record says it was released unproven.
    console.error(`${reason}\n(held ${HOLDS} times; letting the stop through)`);
    record(files, input.cwd, reason);
    return;
  }
  writeFileSync(tally, String(count + 1));
  console.log(JSON.stringify({ decision: "block", reason }));
}

if (isMain(import.meta.url)) main();
