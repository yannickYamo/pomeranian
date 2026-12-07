#!/usr/bin/env node
// pomeranian: check an agent's JSON result against assets/result.schema.json.
//
//   node result-check.mjs <result.json>
//
// Exit 0 when it is valid, 1 with each problem named, 2 on a usage error. When the result
// names its receipts, they are opened: the measure's run record must exist, have measured
// at least one state and end with the exit code the result claims, and each judge's report
// must exist. Paths are read from the folder it is run in, else beside the result. It reads the
// subset of JSON Schema the result schema uses (type, enum, required, properties,
// additionalProperties, items, minimum, maximum, maxItems), with no dependency.

import fs from "node:fs";
import { contradictions, problems, schema, unbacked } from "./measure/result-rules.mjs";

function main(argv) {
  if (argv.length !== 1 || argv[0].startsWith("-")) {
    console.error("usage: result-check.mjs <result.json>");
    return 2;
  }
  let result;
  try {
    result = JSON.parse(fs.readFileSync(argv[0], "utf8"));
  } catch (error) {
    console.error(`result-check: ${argv[0]} is not readable JSON (${error.message})`);
    return 2;
  }
  const shaped = problems(result, schema);
  const found = shaped.length ? shaped : [...contradictions(result), ...unbacked(result, argv[0])];
  if (!found.length) {
    console.log("result: valid");
    return 0;
  }
  console.log(`result: ${found.length} problem(s)`);
  for (const line of found) console.log(`  ${line}`);
  return 1;
}

// Always runs: a check that compares its own path with argv[1] does nothing through a symlink.
process.exitCode = main(process.argv.slice(2));
