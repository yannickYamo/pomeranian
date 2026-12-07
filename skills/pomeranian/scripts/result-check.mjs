#!/usr/bin/env node
// pomeranian: check an agent's JSON result against assets/result.schema.json and its receipts.
//
//   node result-check.mjs <result.json> [--journey <steps file>] [--require verified|provisional]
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
// It reads the subset of JSON Schema the result schema uses (type, enum, required,
// properties, additionalProperties, items, minimum, maximum, maxItems), with no dependency.

import fs from "node:fs";
import { contradictions, problems, schema, standing, unbacked } from "./measure/result-rules.mjs";

const RANK = { blocked: 0, unverified: 1, provisional: 2, verified: 3 };
const USAGE = "usage: result-check.mjs <result.json> [--journey <steps file>] [--require verified|provisional]";

function parse(argv) {
  const options = {};
  const rest = [...argv];
  while (rest.length) {
    const arg = rest.shift();
    if (arg === "--journey" || arg === "--require") {
      const value = rest.shift();
      if (!value || value.startsWith("-")) return null;
      options[arg.slice(2)] = value;
    } else if (arg.startsWith("-") || options.file) return null;
    else options.file = arg;
  }
  if (!options.file || (options.require && !(options.require in RANK && RANK[options.require] >= RANK.provisional))) return null;
  return options;
}

function main(argv) {
  const options = parse(argv);
  if (!options) {
    console.error(USAGE);
    return 2;
  }
  let result;
  try {
    result = JSON.parse(fs.readFileSync(options.file, "utf8"));
  } catch (error) {
    console.error(`result-check: ${options.file} is not readable JSON (${error.message})`);
    return 2;
  }
  const shaped = problems(result, schema);
  const found = shaped.length ? shaped : [...contradictions(result), ...unbacked(result, options.file, options.journey)];
  if (found.length) {
    console.log(`result: ${found.length} problem(s)`);
    for (const line of found) console.log(`  ${line}`);
    return 1;
  }
  const { status, why } = standing(result, options.file);
  console.log(`result: valid, ${status}${why.length ? ` (${why.join("; ")})` : ""}`);
  return options.require && RANK[status] < RANK[options.require] ? 1 : 0;
}

// Always runs: a check that compares its own path with argv[1] does nothing through a symlink.
process.exitCode = main(process.argv.slice(2));
