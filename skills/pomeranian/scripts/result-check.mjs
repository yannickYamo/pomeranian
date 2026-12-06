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
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const schema = JSON.parse(fs.readFileSync(path.join(here, "../assets/result.schema.json"), "utf8"));

const kind = (value) => (Array.isArray(value) ? "array" : value === null ? "null" : Number.isInteger(value) ? "integer" : typeof value);
const fits = (value, type) => [type].flat().some((t) => kind(value) === t || (t === "number" && kind(value) === "integer"));

/** Every problem with `value` at `where`, against `rule`. */
function problems(value, rule, where = "result") {
  if (rule.enum && !rule.enum.includes(value)) return [`${where} is ${JSON.stringify(value)}, not one of ${rule.enum.join(", ")}`];
  if (rule.type && !fits(value, rule.type)) return [`${where} is ${kind(value)}, not ${[rule.type].flat().join(" or ")}`];
  if (value === null) return [];
  const found = [];
  if (rule.minimum !== undefined && value < rule.minimum) found.push(`${where} is under ${rule.minimum}`);
  if (rule.maximum !== undefined && value > rule.maximum) found.push(`${where} is over ${rule.maximum}`);
  if (rule.maxItems !== undefined && value.length > rule.maxItems) found.push(`${where} has more than ${rule.maxItems} items`);
  if (rule.items) value.forEach((item, i) => found.push(...problems(item, rule.items, `${where}[${i}]`)));
  if (rule.type === "object") {
    for (const key of rule.required ?? []) if (!(key in value)) found.push(`${where} has no ${key}`);
    for (const [key, item] of Object.entries(value)) {
      if (rule.properties?.[key]) found.push(...problems(item, rule.properties[key], `${where}.${key}`));
      else if (rule.additionalProperties === false) found.push(`${where} has an unknown field ${key}`);
    }
  }
  return found;
}

/** Fields that are each valid but cannot be true together. */
function contradictions(result) {
  const found = [];
  const ship = result.verdict === "ship";
  if (ship && result.blockers?.length) found.push("result says ship with blockers open");
  if (ship && result.measure_exit) found.push("result says ship with a failing measure");
  if (result.measure_exit === null && !result.not_verified?.length)
    found.push("result was not measured, and not_verified does not say why");
  if (ship !== (result.stopped_by === "ship")) found.push(`result says ${result.verdict} but stopped by ${result.stopped_by}`);
  return found;
}

/** Claims the receipts do not back. */
function unbacked(result, resultFile) {
  const found = [];
  const isFile = (at) => {
    try {
      return fs.statSync(at).isFile();
    } catch {
      return false;
    }
  };
  // A file, never a folder: "" or "." would otherwise name the folder the check runs in.
  const locate = (file) =>
    typeof file === "string" && file.trim() ? [path.resolve(file), path.resolve(path.dirname(resultFile), file)].find(isFile) : undefined;
  const measure = result.receipts?.measure;
  if (measure) {
    const at = locate(measure);
    const record = (() => {
      try {
        return at && JSON.parse(fs.readFileSync(at, "utf8"));
      } catch {
        return null;
      }
    })();
    if (!record) found.push(`receipts.measure ${measure} cannot be read`);
    else {
      if (record.exit !== result.measure_exit)
        found.push(`result says measure_exit ${result.measure_exit}, the run record says ${record.exit}`);
      if (!record.states && record.exit !== 2) found.push("the run record measured no state");
    }
  } else if (result.measure_exit !== null && result.receipts) found.push("result says it was measured and names no run record");
  for (const report of result.receipts?.judges ?? []) if (!locate(report)) found.push(`receipts.judges ${report} does not exist`);
  if (result.verdict === "ship" && result.self_reviewed === false && result.receipts && !result.receipts.judges?.length)
    found.push("result says a fresh reviewer gave the verdict and names no judge report");
  return found;
}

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
