// Evidence that a tool's work reached the product, not only that its skill was read. When the
// brief names its moments, each maker the ledger says ran names the moment it serves, `where`
// it is built (a file, and a selector or name found in it) and `checked_by`: a check the last
// measure ran in the browser (its record's `walked`) whose state passed at every width. The
// gate proves the tool was used; this proves it was built and seen working; the judges say if
// it is good.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { registryTool } from "./routing.mjs";

const read = (file) => (file && existsSync(file) ? readFileSync(file, "utf8") : null);

/** The project a result belongs to: the folder holding its `.pomeranian/`. */
export function projectOf(resultFile) {
  // Resolved first: ".pomeranian/result.json", as the gate names it, has no folder before it to find.
  const file = path.resolve(resultFile);
  const at = file.lastIndexOf(`${path.sep}.pomeranian${path.sep}`);
  return at > 0 ? file.slice(0, at) : path.dirname(file);
}

/** The checks the last measure ran (receipts.measure names its record): name → { ran, failed }. */
function walkedChecks(result, root) {
  try {
    return JSON.parse(read(result.receipts?.measure && path.resolve(root, result.receipts.measure)) ?? "{}").walked ?? {};
  } catch {
    return {};
  }
}

/** What is missing from one maker's evidence: its moment, its place in the code, its walked check. */
function entryProblems(entry, names, root, walked) {
  const found = [];
  if (!names.includes(entry.moment)) found.push(`moment "${entry.moment ?? ""}" is not one of the brief's (${names.join("; ")})`);
  const code = read(entry.where?.file && path.resolve(root, entry.where.file));
  if (!code) found.push(`where.file ${entry.where?.file ?? "(none)"} does not exist`);
  else if (!entry.where.selector || !code.includes(entry.where.selector))
    found.push(`${entry.where.file} does not contain "${entry.where.selector ?? ""}"`);
  const check = walked[entry.checked_by ?? ""];
  if (!check?.ran.length) found.push(`checked_by "${entry.checked_by ?? ""}" is not a check the last measure ran`);
  else if (check.failed.length) found.push(`checked_by "${entry.checked_by}" failed at ${check.failed.join(", ")} px`);
  return found.map((p) => `${entry.tool}: ${p}`);
}

/** Problems with the evidence of every maker that ran, when the brief names its moments. */
export function evidenceProblems(result, moments, resultFile) {
  if (!moments?.length) return [];
  const root = projectOf(resultFile);
  const walked = walkedChecks(result, root);
  const names = moments.map((m) => m.name);
  return (result.tools ?? [])
    .filter((entry) => entry.ran && registryTool(entry.tool)?.role === "maker")
    .flatMap((entry) => entryProblems(entry, names, root, walked));
}
