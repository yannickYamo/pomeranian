// The rules result-check.mjs applies to an agent's result: its shape against the schema,
// fields that cannot be true together, and claims its receipts do not back. Kept apart
// from the command so each rule is tested on its own.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fingerprint } from "./record.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const schema = JSON.parse(fs.readFileSync(path.join(here, "../../assets/result.schema.json"), "utf8"));

const kind = (value) => (Array.isArray(value) ? "array" : value === null ? "null" : Number.isInteger(value) ? "integer" : typeof value);
const fits = (value, type) => [type].flat().some((t) => kind(value) === t || (t === "number" && kind(value) === "integer"));

/** Every problem with `value` at `where`, against `rule`. */
export function problems(value, rule, where = "result") {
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
export function contradictions(result) {
  const found = [];
  const ship = result.verdict === "ship";
  if (ship && result.blockers?.length) found.push("result says ship with blockers open");
  if (ship && result.measure_exit) found.push("result says ship with a failing measure");
  if (result.measure_exit === null && !result.not_verified?.length)
    found.push("result was not measured, and not_verified does not say why");
  if (ship !== (result.stopped_by === "ship")) found.push(`result says ${result.verdict} but stopped by ${result.stopped_by}`);
  return found;
}

const isFile = (at) => {
  try {
    return fs.statSync(at).isFile();
  } catch {
    return false;
  }
};
// A file, never a folder: "" or "." would otherwise name the folder the check runs in.
// Read from the folder the check runs in, else beside the result.
const locator = (resultFile) => (file) =>
  typeof file === "string" && file.trim() ? [path.resolve(file), path.resolve(path.dirname(resultFile), file)].find(isFile) : undefined;
const readJson = (at) => {
  try {
    return at && JSON.parse(fs.readFileSync(at, "utf8"));
  } catch {
    return null;
  }
};
const sha256 = (at) => createHash("sha256").update(fs.readFileSync(at)).digest("hex");
// The verdict a judge's report opens with: "Verdict: ship" or "Verdict: not yet".
const verdictOf = (at) => /^[\s*#>_]*verdict\W*(ship|not yet)\b/im.exec(fs.readFileSync(at, "utf8"))?.[1].toLowerCase();

/** Claims the receipts do not back. `journey`, when the caller names one, is the steps file the measure must have walked. */
export function unbacked(result, resultFile, journey) {
  const found = [];
  const locate = locator(resultFile);
  const measure = result.receipts?.measure;
  if (measure) {
    const record = readJson(locate(measure));
    if (!record) found.push(`receipts.measure ${measure} cannot be read`);
    else {
      if (record.exit !== result.measure_exit)
        found.push(`result says measure_exit ${result.measure_exit}, the run record says ${record.exit}`);
      if (!record.states && record.exit !== 2) found.push("the run record measured no state");
    }
  } else if (result.measure_exit !== null && result.receipts) found.push("result says it was measured and names no run record");
  for (const report of result.receipts?.judges ?? []) {
    const at = locate(report);
    if (!at) found.push(`receipts.judges ${report} does not exist`);
    else if (result.verdict === "ship" && verdictOf(at) === "not yet")
      found.push(`result says ship, the judge report ${report} says not yet`);
  }
  if (result.verdict === "ship" && result.self_reviewed === false && result.receipts && !result.receipts.judges?.length)
    found.push("result says a fresh reviewer gave the verdict and names no judge report");
  if (journey) {
    const record = readJson(locate(result.receipts?.measure));
    if (!isFile(journey)) found.push(`the journey ${journey} cannot be read`);
    else if (record?.steps?.sha256 !== sha256(journey)) found.push(`the run record did not walk the journey ${journey}`);
  }
  return found;
}

/**
 * How far the receipts carry the result, for a caller that decides what to accept:
 * blocked (it says not yet), verified (a clean measure that walked a journey, on the project
 * as it is now, and a fresh judge's ship written after that measure), provisional (one of
 * the two), unverified (neither). The project is as it was measured when its fingerprint
 * (record.mjs) is the same now.
 */
export function standing(result, resultFile) {
  if (result.verdict !== "ship") return { status: "blocked", why: result.blockers ?? [] };
  const locate = locator(resultFile);
  const why = [];
  const record = readJson(locate(result.receipts?.measure));
  let measured = false;
  if (!record) why.push(result.measure_exit === null ? "not measured" : "no run record backs the measure");
  else if (record.exit !== 0 || !record.states) why.push("the run record is not a clean measure");
  else if (!record.steps) why.push("the measure walked no journey (--steps)");
  else if (!record.project?.fingerprint) why.push("the run record has no project fingerprint");
  else if (fingerprint(record.project.folder) !== record.project.fingerprint) why.push("files changed after the measure");
  else measured = true;
  let judged = false;
  // A file's time is kept coarser than the clock, so a report written just after the
  // measure can read a few milliseconds before it: a second's slack.
  const measuredAt = Date.parse(record?.at) - 1000;
  const reports = (result.receipts?.judges ?? []).map(locate).filter(Boolean);
  if (result.self_reviewed) why.push("self-reviewed: no fresh judge");
  else if (!reports.length) why.push("no judge report");
  else if (!reports.every((report) => verdictOf(report) === "ship")) why.push("a judge report does not open with Verdict: ship");
  else if (reports.some((report) => fs.statSync(report).mtimeMs < measuredAt)) why.push("a judge report is older than the measure");
  else judged = true;
  return { status: measured && judged ? "verified" : measured || judged ? "provisional" : "unverified", why };
}
