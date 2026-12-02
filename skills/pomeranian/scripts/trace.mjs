#!/usr/bin/env node
// pomeranian: the trace of a run, one JSON line per event, written by the conductor.
//
//   node trace.mjs add <projectDir> <runId> <event> '<json>'
//   node trace.mjs summary <projectDir> [runId]
//
// `add` appends {ts, run, stage, agent, event, status, data} to
// <projectDir>/.pomeranian/runs/<runId>.jsonl. The JSON may name `stage`, `agent` and
// `status` (completed by default); everything else in it is the event's data. A step that
// timed out is status unknown: it may have done its work. An event or status not listed
// below is refused with exit code 2. The data some events must carry:
//   judge_verdict  {check, verdict: pass|fail, evidence}
//   owner_vote     {check, verdict: pass|fail} on a check the judge gave in this run, or
//                  {pick} for a choice between directions
//   route          {part, tool, reason}, and {owner: right|wrong} once the owner has judged it
//
// `summary` prints the counts per event, the judge's fails per check, the transition
// failure matrix (the last stage that completed against the stage that failed), each
// verdict the owner voted on beside the judge's with the judge's TPR and TNR per check (an
// owner fail is the positive), and the routing accuracy when the owner judged routes.

import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const EVENTS = new Set([
  "pack_ready",
  "route",
  "direction_proposed",
  "direction_chosen",
  "build_measured",
  "judge_verdict",
  "owner_vote",
  "owner_correction",
  "ruling",
  "open_decision",
  "round_started",
  "done",
  "error",
]);
const STATUSES = new Set(["completed", "failed", "partial", "stale", "unknown"]);
const VERDICTS = new Set(["pass", "fail"]);
const USAGE = "usage: node trace.mjs add <projectDir> <runId> <event> '<json>'\n       node trace.mjs summary <projectDir> [runId]";

class Refused extends Error {}

const runsDir = (projectDir) => path.join(projectDir, ".pomeranian", "runs");
const runFile = (projectDir, runId) => {
  if (!/^[\w-][\w.-]*$/.test(runId ?? "")) throw new Refused(`run id "${runId}" must be letters, digits, dots, dashes or underscores`);
  return path.join(runsDir(projectDir), `${runId}.jsonl`);
};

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
  if (event === "judge_verdict" && (!data.check || !VERDICTS.has(data.verdict)))
    throw new Refused("a judge_verdict needs a check and a verdict of pass or fail");
  if (event === "owner_vote" && !data.pick && (!data.check || !VERDICTS.has(data.verdict)))
    throw new Refused("an owner_vote needs a check and a verdict of pass or fail, or a pick");
  if (event === "route" && "owner" in data && data.owner !== "right" && data.owner !== "wrong")
    throw new Refused("the owner's reading of a route is right or wrong");
  mkdirSync(runsDir(projectDir), { recursive: true });
  const line = { ts: new Date().toISOString(), run: runId, stage, agent, event, status, data };
  appendFileSync(file, `${JSON.stringify(line)}\n`);
}

function readRuns(projectDir, runId) {
  const files = runId
    ? [runFile(projectDir, runId)]
    : existsSync(runsDir(projectDir))
      ? readdirSync(runsDir(projectDir))
          .filter((name) => name.endsWith(".jsonl"))
          .sort()
          .map((name) => path.join(runsDir(projectDir), name))
      : [];
  if (runId && !existsSync(files[0])) throw new Refused(`no trace for run "${runId}"`);
  const runs = [];
  let unreadable = 0;
  for (const file of files) {
    const events = [];
    for (const text of readFileSync(file, "utf8").split("\n")) {
      if (!text.trim()) continue;
      try {
        events.push(JSON.parse(text));
      } catch {
        unreadable++;
      }
    }
    runs.push(events);
  }
  return { runs, unreadable };
}

function table(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => String(row[i]).length)));
  return rows
    .map((row) =>
      row
        .map((cell, i) => String(cell).padEnd(widths[i]))
        .join("  ")
        .trimEnd(),
    )
    .join("\n");
}

function summary(projectDir, runId) {
  if (!projectDir) throw new Refused(USAGE);
  const { runs, unreadable } = readRuns(projectDir, runId);
  const events = runs.flat();
  console.log(
    `pomeranian trace: ${runs.length} run(s), ${events.length} event(s)${unreadable ? `, ${unreadable} unreadable line(s) skipped` : ""}`,
  );

  const counts = new Map();
  for (const { event } of events) counts.set(event, (counts.get(event) || 0) + 1);
  console.log("\nEvents");
  console.log(counts.size ? table([...counts].sort((a, b) => b[1] - a[1])) : "  none");

  const fails = new Map();
  for (const { event, data } of events)
    if (event === "judge_verdict" && data?.verdict === "fail") fails.set(data.check, (fails.get(data.check) || 0) + 1);
  console.log("\nJudge fails per check");
  console.log(fails.size ? table([...fails].sort((a, b) => b[1] - a[1])) : "  none");

  // Per run, in order: each failed event is counted against the last stage that completed.
  const matrix = new Map();
  for (const run of runs) {
    let last = "(start)";
    for (const { stage, status } of run) {
      if (!stage) continue;
      if (status === "completed") last = stage;
      else if (status === "failed") {
        const key = `${last}\u0000${stage}`;
        matrix.set(key, (matrix.get(key) || 0) + 1);
      }
    }
  }
  console.log("\nTransition failures (last stage completed × stage failed)");
  if (matrix.size) {
    const pairs = [...matrix.keys()].map((key) => key.split("\u0000"));
    const from = [...new Set(pairs.map(([a]) => a))];
    const to = [...new Set(pairs.map(([, b]) => b))];
    console.log(table([["", ...to], ...from.map((a) => [a, ...to.map((b) => matrix.get(`${a}\u0000${b}`) || 0)])]));
  } else console.log("  none");

  // The last word on each check of each run, from the judge and from the owner.
  const pairs = new Map();
  for (const { run, event, data } of events) {
    if (!data?.check || (event !== "judge_verdict" && event !== "owner_vote")) continue;
    const key = `${run}\u0000${data.check}`;
    if (!pairs.has(key)) pairs.set(key, { run, check: data.check });
    pairs.get(key)[event === "judge_verdict" ? "judge" : "owner"] = data.verdict;
  }
  const voted = [...pairs.values()].filter((pair) => pair.judge && pair.owner);
  console.log("\nJudge beside the owner");
  if (voted.length) {
    const rows = voted.map(({ run, check, judge, owner }) => [run, check, judge, owner, judge === owner ? "" : "differs"]);
    console.log(table([["run", "check", "judge", "owner", ""], ...rows]));
    const rate = (hits, of) => (of ? `${Math.round((100 * hits) / of)}% (${hits}/${of})` : "-");
    const checks = [...new Set(voted.map(({ check }) => check))];
    const per = checks.map((check) => {
      const mine = voted.filter((pair) => pair.check === check);
      const fails = mine.filter(({ owner }) => owner === "fail");
      const passes = mine.filter(({ owner }) => owner === "pass");
      return [
        check,
        rate(fails.filter(({ judge }) => judge === "fail").length, fails.length),
        rate(passes.filter(({ judge }) => judge === "pass").length, passes.length),
      ];
    });
    console.log(`\n${table([["check", "TPR", "TNR"], ...per])}`);
  } else console.log("  none");

  const judged = events.filter(({ event, data }) => event === "route" && data?.owner);
  if (judged.length) {
    const right = judged.filter(({ data }) => data.owner === "right").length;
    console.log(`\nRouting, judged by the owner: ${right} of ${judged.length} right`);
  }
}

try {
  const [command, ...args] = process.argv.slice(2);
  if (command === "add") add(...args);
  else if (command === "summary") summary(...args);
  else throw new Refused(USAGE);
} catch (error) {
  console.error(error.message);
  process.exitCode = error instanceof Refused ? 2 : 1;
}
