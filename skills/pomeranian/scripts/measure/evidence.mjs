// Evidence that a tool's work reached the product, not only that its skill was read. When the
// brief names its moments, each maker the ledger says ran names the moment it serves, `where`
// it is built (a file, and a selector or name found in it) and `checked_by`: the check in the
// steps file the measure walked that reaches that state in the browser. The gate proves the
// tool was used; this proves it was built where it says and walked; the judges say if it works.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { registryTool } from "./routing.mjs";

const read = (file) => (file && existsSync(file) ? readFileSync(file, "utf8") : null);

/** The project a result belongs to: the folder holding its `.pomeranian/`. */
export function projectOf(resultFile) {
  const at = resultFile.lastIndexOf(`${path.sep}.pomeranian${path.sep}`);
  return at > 0 ? resultFile.slice(0, at) : path.dirname(resultFile);
}

/** The steps file the last measure walked (receipts.measure names its record), as text. */
function stepsText(result, root) {
  const record = read(result.receipts?.measure && path.resolve(root, result.receipts.measure));
  try {
    return read(record && path.resolve(root, JSON.parse(record).steps?.file ?? ""));
  } catch {
    return null;
  }
}

/** What is missing from one maker's evidence: its moment, its place in the code, its walked check. */
function entryProblems(entry, names, root, steps) {
  const found = [];
  if (!names.includes(entry.moment)) found.push(`moment "${entry.moment ?? ""}" is not one of the brief's (${names.join("; ")})`);
  const code = read(entry.where?.file && path.resolve(root, entry.where.file));
  if (!code) found.push(`where.file ${entry.where?.file ?? "(none)"} does not exist`);
  else if (!entry.where.selector || !code.includes(entry.where.selector))
    found.push(`${entry.where.file} does not contain "${entry.where.selector ?? ""}"`);
  const walked = steps && entry.checked_by && [`"${entry.checked_by}"`, `'${entry.checked_by}'`].some((q) => steps.includes(q));
  if (!walked) found.push(`checked_by "${entry.checked_by ?? ""}" is not a check in the measured steps file`);
  return found.map((p) => `${entry.tool}: ${p}`);
}

/** Problems with the evidence of every maker that ran, when the brief names its moments. */
export function evidenceProblems(result, moments, resultFile) {
  if (!moments?.length) return [];
  const root = projectOf(resultFile);
  const steps = stepsText(result, root);
  const names = moments.map((m) => m.name);
  return (result.tools ?? [])
    .filter((entry) => entry.ran && registryTool(entry.tool)?.role === "maker")
    .flatMap((entry) => entryProblems(entry, names, root, steps));
}
