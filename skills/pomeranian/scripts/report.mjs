#!/usr/bin/env node
// pomeranian: what works across runs, from the lines result-check.mjs appends.
//
//   node report.mjs [runs.jsonl]
//
// Reads .pomeranian/runs.jsonl in the folder it is run in, or the file named, and prints the
// runs by status and verdict, how they stopped, each tool's run rate with its most common
// skip reasons, the reasons tools were skipped overall, and the measure's most common
// failing checks. Plain text. Exit 0, or 2 when the file cannot be read.

import { readFileSync } from "node:fs";

const count = (map, key, by = 1) => map.set(key, (map.get(key) ?? 0) + by);
const top = (map, n = 3) =>
  [...map]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .slice(0, n)
    .map(([key, k]) => `${key} (${k})`)
    .join(", ");

/** The report's lines, from the runs file's text. */
function report(text) {
  const runs = [];
  let unreadable = 0;
  for (const line of text.split("\n").filter((l) => l.trim())) {
    try {
      const run = JSON.parse(line);
      if (run && typeof run === "object") runs.push(run);
      else unreadable++;
    } catch {
      unreadable++;
    }
  }
  if (!runs.length) return [`runs: none${unreadable ? ` (${unreadable} unreadable lines)` : ""}`];
  const statuses = new Map();
  const verdicts = new Map();
  const stops = new Map();
  const tools = new Map();
  const reasons = new Map();
  const failing = new Map();
  const problems = new Map();
  const blocked = new Map();
  let shipped = 0;
  let rounds = 0;
  let measured = 0;
  let elapsed = 0;
  let tokens = 0;
  for (const run of runs) {
    count(statuses, run.status ?? "unknown");
    if (run.verdict) count(verdicts, run.verdict);
    if (run.stopped_by) count(stops, run.stopped_by);
    rounds += Number(run.rounds) || 0;
    for (const t of Array.isArray(run.tools) ? run.tools : []) {
      if (!tools.has(t.tool)) tools.set(t.tool, { ran: 0, of: 0, why: new Map() });
      const row = tools.get(t.tool);
      row.of++;
      if (t.ran) row.ran++;
      else {
        count(row.why, t.skipped_why ?? "no reason");
        count(reasons, String(t.skipped_why ?? "").trim() || "no reason given");
      }
    }
    if (Array.isArray(run.failing)) {
      measured++;
      for (const check of run.failing) count(failing, check);
    }
    for (const j of Array.isArray(run.blocked_by) ? run.blocked_by : []) count(blocked, j);
    if (run.verdict === "ship") shipped++;
    for (const p of Array.isArray(run.problems) ? run.problems : []) count(problems, p.replace(/:.*$|\s\(.*$/, ""));
    elapsed += Number(run.cost?.elapsed_ms) || 0;
    tokens += Number(run.cost?.tokens) || 0;
  }
  const lines = [
    `runs: ${runs.length}; ${top(statuses, 9)}${unreadable ? `; ${unreadable} unreadable lines` : ""}`,
    `verdicts: ${top(verdicts) || "none"}; stopped by: ${top(stops, 9) || "none"}; ${(rounds / runs.length).toFixed(1)} rounds on average`,
  ];
  if (elapsed || tokens)
    lines.push(
      `cost: ${(elapsed / 60000).toFixed(1)} min${tokens ? `, ${tokens} tokens` : ""} in all${shipped && tokens ? `; ${Math.round(tokens / shipped)} tokens per ship` : ""}`,
    );
  if (blocked.size) lines.push(`blocked by: ${top(blocked, 5)}`);
  if (tools.size) {
    const width = Math.max(4, ...[...tools.keys()].map((k) => String(k).length));
    lines.push("", `${"tool".padEnd(width)}  ran    rate  top skip reasons`);
    for (const [tool, row] of [...tools].sort(
      (a, b) => a[1].ran / a[1].of - b[1].ran / b[1].of || String(a[0]).localeCompare(String(b[0])),
    ))
      lines.push(
        `${String(tool).padEnd(width)}  ${`${row.ran}/${row.of}`.padEnd(5)} ${`${Math.round((100 * row.ran) / row.of)}%`.padStart(4)}  ${top(row.why)}`.trimEnd(),
      );
    lines.push("", `skip reasons: ${top(reasons, 5) || "none"}`);
  } else lines.push("", "tools: no run kept a ledger");
  if (problems.size) lines.push(`problems: ${top(problems, 5)}`);
  lines.push(
    measured ? `failing checks (${measured} run records): ${top(failing, 5) || "none"}` : "failing checks: no run record was reachable",
  );
  return lines;
}

function main(argv) {
  if (argv.length > 1 || argv[0]?.startsWith("-")) {
    console.error("usage: report.mjs [runs.jsonl]");
    return 2;
  }
  const file = argv[0] ?? ".pomeranian/runs.jsonl";
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch (error) {
    console.error(`report: ${file} cannot be read (${error.message})`);
    return 2;
  }
  for (const line of report(text)) console.log(line);
  return 0;
}

// Always runs: a check that compares its own path with argv[1] does nothing through a symlink.
process.exitCode = main(process.argv.slice(2));
