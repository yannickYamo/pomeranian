#!/usr/bin/env node
// pomeranian: check an agent's JSON result against assets/result.schema.json and its receipts.
//
//   node result-check.mjs <result.json> [--brief <BRIEF.md>] [--journey <steps file>] [--require verified|provisional] [--draft]
//
// --draft (with --brief) first writes the result from what the scripts hold: the measure's
// record, the route, the receipts on disk, the skills the run gate saw loaded. What the agent
// already wrote is kept; then the check runs as usual and names what is left.
//
// Exit 0 when it is valid, 1 with each problem named, 2 on a usage error. When the result
// names its receipts, they are opened: the measure's run record must exist, have measured
// at least one state and end with the exit code the result claims, and each judge's report
// must exist and must not say not yet under a ship. Paths are read from the folder it is
// run in, else beside the result.
//
// A valid result then gets one status, for the caller to decide what it accepts:
//   verified     measured clean along a journey (--steps) on the project as it is now (the run
//                record's fingerprint of its files still holds), and judged ship by a fresh
//                judge whose report was written after that measure
//   provisional  one of the two
//   unverified   neither
//   blocked      the result says not yet
// --journey names the steps file the caller requires: the run record must have walked it.
// --require makes a lower status exit 1.
//
// The tool ledger (`tools`): a tool that did not run says why, and at standard or thorough
// effort time or budget is no reason. With a brief (--brief, else receipts.brief) the brief
// is routed as route.mjs does, and every installed tool it lists as Required must be in the
// ledger, run or skipped for an accepted reason. The other routed tools and a tool's commands
// outside the review's own are information: the status line ends with the tools that ran.
//
// Every check appends one line to .pomeranian/runs.jsonl in the folder it is run in: the
// status, the verdict, the tools that ran and why others did not, the rounds, the stop, the
// cost, and the measure's failing checks; scripts/report.mjs reads them across runs.
//
// It reads the subset of JSON Schema the result schema uses (type, enum, required,
// properties, additionalProperties, items, minimum, maximum, maxItems), with no dependency.

import fs from "node:fs";
import path from "node:path";
import { writeDraft } from "./measure/draft.mjs";
import { checkpointProblems } from "./measure/start.mjs";
import {
  contradictions,
  problems,
  coverageProblems,
  reviewProblems,
  schema,
  sweepProblems,
  standing,
  toolLedger,
  toolProblems,
  toolSummary,
  unbacked,
} from "./measure/result-rules.mjs";
import { evidenceProblems } from "./measure/evidence.mjs";
import { effectProblems } from "./measure/effect-reading.mjs";
import { route } from "./measure/routing.mjs";

const RANK = { blocked: 0, evaluated: 0, unverified: 1, provisional: 2, verified: 3 };
const USAGE =
  "usage: result-check.mjs <result.json> [--brief <BRIEF.md>] [--journey <steps file>] [--require verified|provisional] [--draft]";

function parse(argv) {
  const options = {};
  const rest = [...argv];
  while (rest.length) {
    const arg = rest.shift();
    if (arg === "--draft") options.draft = true;
    else if (arg === "--journey" || arg === "--require" || arg === "--brief") {
      const value = rest.shift();
      if (!value || value.startsWith("-")) return null;
      options[arg.slice(2)] = value;
    } else if (arg.startsWith("-") || options.file) return null;
    else options.file = arg;
  }
  // A draft is written from the brief: the one named, else the one where a run keeps it.
  // Looked for in the project the result belongs to (the folder above its own), then where the check was typed.
  const above = options.file ? path.resolve(path.dirname(options.file), "..") : ".";
  if (options.draft && !options.brief)
    options.brief = [path.join(above, "BRIEF.md"), "BRIEF.md", path.join(".pomeranian", "BRIEF.md")].find((name) => fs.existsSync(name));
  if (options.draft && !options.brief) return { problem: "--draft needs the brief it is drafted from: --brief <BRIEF.md>" };
  if (!options.file || (options.require && !(options.require in RANK && RANK[options.require] >= RANK.provisional))) return null;
  return options;
}

const readText = (at) => {
  try {
    return fs.readFileSync(at, "utf8");
  } catch {
    return undefined;
  }
};
// The brief from --brief, else the result's receipts.brief, read from the folder it is run
// in, else beside the result.
const briefOf = (result, options) =>
  options.brief
    ? readText(options.brief)
    : [result?.receipts?.brief]
        .filter((b) => typeof b === "string" && b.trim())
        // As the draft writes it (from the project, the folder above the result's), then from here, then beside the result.
        .flatMap((b) => [path.resolve(path.dirname(options.file), "..", b), b, path.resolve(path.dirname(options.file), b)])
        .map(readText)
        .find((t) => t !== undefined);

// One line per check in .pomeranian/runs.jsonl, for report.mjs. A folder that cannot be
// written is said once on stderr, never a failure of the check.
function log(result, options, status, found, ledger, routing) {
  const failing = (() => {
    const at = [
      result.receipts?.measure,
      result.receipts?.measure && path.resolve(path.dirname(options.file), result.receipts.measure),
    ].find((p) => typeof p === "string" && readText(p) !== undefined);
    try {
      return at ? JSON.parse(readText(at)).failing : undefined;
    } catch {
      return undefined;
    }
  })();
  const line = {
    at: new Date().toISOString(),
    result: path.resolve(options.file),
    status,
    ...(found.length ? { problems: found } : {}),
    verdict: result.verdict,
    measure_exit: result.measure_exit,
    effort: result.effort ?? "standard",
    ...(routing ? { routing: routing.guessed ? "guessed" : "declared" } : {}),
    tools: ledger,
    rounds: result.rounds,
    stopped_by: result.stopped_by,
    ...(result.cost ? { cost: result.cost } : {}),
    // Which judge rows blocked: across runs, where the guidance is weakest.
    ...(Array.isArray(result.blockers) && result.blockers.length
      ? { blocked_by: [...new Set(result.blockers.flatMap((b) => String(b).match(/\bJ-\d+\b/g) ?? ["unlabelled"]))] }
      : {}),
    ...(Array.isArray(failing) ? { failing } : {}),
  };
  // Kept with the result it checks (the run's own folder), from wherever the check was typed.
  const beside = path.dirname(path.resolve(options.file));
  const runs = path.basename(beside) === ".pomeranian" ? beside : ".pomeranian";
  try {
    fs.mkdirSync(runs, { recursive: true });
    fs.appendFileSync(path.join(runs, "runs.jsonl"), `${JSON.stringify(line)}\n`);
  } catch (error) {
    console.error(`result-check: .pomeranian/runs.jsonl not written (${error.code ?? error.message})`);
  }
}

function main(argv) {
  const options = parse(argv);
  if (!options || options.problem) {
    console.error(options?.problem ? `result-check: ${options.problem}\n${USAGE}` : USAGE);
    return 2;
  }
  if (options.brief && readText(options.brief) === undefined) {
    console.error(`result-check: the brief ${options.brief} cannot be read`);
    return 2;
  }
  let result;
  try {
    if (options.draft) console.log(writeDraft(options.file, options.brief));
    result = JSON.parse(fs.readFileSync(options.file, "utf8"));
  } catch (error) {
    console.error(`result-check: ${options.file} is not readable JSON (${error.message})`);
    return 2;
  }
  const shaped = problems(result, schema);
  if (shaped.length && (result === null || typeof result !== "object" || Array.isArray(result))) {
    console.log(`result: ${shaped.length} problem(s)`);
    for (const line of shaped) console.log(`  ${line}`);
    return 1;
  }
  const briefText = shaped.length ? undefined : briefOf(result, options);
  const routing = briefText === undefined ? null : route(briefText);
  const found = shaped.length
    ? shaped
    : [
        ...contradictions(result),
        ...unbacked(result, options.file, options.journey),
        ...toolProblems(result, routing, briefText, options.file),
        ...coverageProblems(result, routing, briefText),
        ...(briefText === undefined ? [] : checkpointProblems(result, briefText, Boolean(routing?.context.existing))),
        // At a checkpoint the first screens are shown before the review; the review ends the build.
        ...(result.stopped_by === "checkpoint" ? [] : reviewProblems(result, routing, options.file)),
        // An effect the person asked for by name is shown on the part they named.
        ...(result.stopped_by === "checkpoint" ? [] : effectProblems(routing, options.file)),
        ...evidenceProblems(result, routing?.context.moments, options.file),
        ...sweepProblems(result, routing, options.file),
      ];
  const ledger = shaped.length ? [] : toolLedger(result, routing);
  if (found.length) {
    console.log(`result: ${found.length} problem(s)`);
    for (const line of found) console.log(`  ${line}`);
    log(result, options, "invalid", found, ledger, routing);
    return 1;
  }
  const { status, why } = standing(result, options.file);
  console.log(`result: valid, ${status}${why.length ? ` (${why.join("; ")})` : ""}; ${toolSummary(ledger, routing?.guessed)}`);
  log(result, options, status, [], ledger, routing);
  return options.require && RANK[status] < RANK[options.require] ? 1 : 0;
}

// Always runs: a check that compares its own path with argv[1] does nothing through a symlink.
process.exitCode = main(process.argv.slice(2));
