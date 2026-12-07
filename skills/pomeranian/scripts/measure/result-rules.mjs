// The rules result-check.mjs applies to an agent's result: its shape against the schema,
// fields that cannot be true together, and claims its receipts do not back. Kept apart
// from the command so each rule is tested on its own.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

/** Claims the receipts do not back. */
export function unbacked(result, resultFile) {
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
