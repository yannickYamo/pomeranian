// The rules result-check.mjs applies to an agent's result: its shape against the schema,
// fields that cannot be true together, and claims its receipts do not back. Kept apart
// from the command so each rule is tested on its own.

import { lastSteps, reviewCard } from "./review-card.mjs";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { projectOf } from "./evidence.mjs";
import { fileURLToPath } from "node:url";
import { fingerprint } from "./record.mjs";
import { installedSkill, meets, readBrief, registryTool, sameTool, TABLE } from "./routing.mjs";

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
  // Whoever built it cannot be the one who says ship: only a prototype's or a one-line fix's verdict is the builder's own.
  if (ship && result.self_reviewed && result.effort !== "quick" && result.mode !== "evaluate")
    found.push(
      'result says ship and no fresh reader gave the verdict: start one, or hand over "not yet" with stopped_by "no reviewer" and say so first',
    );
  if (result.measure_exit === null && !result.not_verified?.length)
    found.push("result was not measured, and not_verified does not say why");
  // An evaluation stops once judged, whatever the verdict; a build stops at ship or a limit.
  if (result.mode === "evaluate") {
    if (result.stopped_by !== "evaluated") found.push(`an evaluation is stopped by "evaluated", not ${result.stopped_by}`);
  } else if (ship !== (result.stopped_by === "ship")) found.push(`result says ${result.verdict} but stopped by ${result.stopped_by}`);
  // A checkpoint shows the first screens before the rest is built: what is left is named.
  if (result.stopped_by === "checkpoint" && !(result.coverage?.walked < result.coverage?.of))
    found.push('stopped by "checkpoint" needs result.coverage with fewer walked than there are');
  if (result.stopped_by === "evaluated" && result.mode !== "evaluate") found.push('stopped by "evaluated" needs result.mode "evaluate"');
  (result.tools ?? []).forEach((entry, i) => {
    if (!entry.ran && !entry.skipped_why?.trim())
      found.push(`result.tools[${i}] (${entry.tool}) did not run and skipped_why does not say why`);
  });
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
export const verdictOf = (at) => /^[\s*#>_]*verdict\W*(ship|not yet)\b/im.exec(fs.readFileSync(at, "utf8"))?.[1].toLowerCase();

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
  if (result.receipts?.brief && !locate(result.receipts.brief)) found.push(`receipts.brief ${result.receipts.brief} does not exist`);
  for (const entry of result.tools ?? [])
    if (entry.receipt !== undefined && !locate(entry.receipt)) found.push(`the receipt of ${entry.tool}, ${entry.receipt}, does not exist`);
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
/**
 * Why the tools the result says ran are not proven: the run gate's tool-use.json beside the
 * result must hold a proof for each of them, every claim proven, and no stop released unproven.
 * Checked by what it proves, not by file times: an agent checking before its own stop sees the
 * proof of the stop before.
 */
function toolProofGaps(result, resultFile) {
  const ran = (result.tools ?? []).filter((t) => t.ran);
  if (!ran.length) return [];
  const record = readJson(path.join(path.dirname(resultFile), "tool-use.json"));
  if (!record?.proof) return ["tool use not proven (no tool-use.json from the run gate)"];
  if (record.released_unproven) return ["the run gate released the stop unproven"];
  const proven = (tool) => record.proof.some((p) => p.proven && sameTool(p.skill, { tool, label: registryTool(tool)?.id }));
  const unproven = [...record.proof.filter((p) => !p.proven).map((p) => p.skill), ...ran.map((t) => t.tool).filter((t) => !proven(t))];
  return unproven.length ? [`tool use unproven: ${[...new Set(unproven)].join(", ")}`] : [];
}

/** True when two paths name one folder on disk, links followed; false when either is missing. */
function sameFolder(a, b) {
  try {
    return fs.realpathSync(a) === fs.realpathSync(b);
  } catch {
    return false;
  }
}

export function standing(result, resultFile) {
  // An evaluation judges what exists: it is evaluated, its verdict beside it, never verified.
  if (result.mode === "evaluate") return { status: "evaluated", why: result.blockers ?? [] };
  if (result.verdict !== "ship") return { status: "blocked", why: result.blockers ?? [] };
  const locate = locator(resultFile);
  const why = [];
  const record = readJson(locate(result.receipts?.measure));
  let measured = false;
  if (!record) why.push(result.measure_exit === null ? "not measured" : "no run record backs the measure");
  else if (record.exit !== 0 || !record.states) why.push("the run record is not a clean measure");
  else if (record.recheck) why.push("the last measure was a recheck of what had failed: run the full measure once before the verdict");
  else if (!record.steps) why.push("the measure walked no journey (--steps)");
  else if (!record.project?.fingerprint)
    why.push("the run record has no project fingerprint (over 50,000 files or unreadable: measure from the project's own folder)");
  // The measured folder is the result's own project, or the folder the check is run from (a result kept elsewhere).
  else if (![projectOf(path.resolve(resultFile)), process.cwd()].some((own) => sameFolder(record.project.folder, own)))
    why.push(`the run record measured another project (${record.project.folder})`);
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
  // Unproven tool use keeps a run below verified: the agent may stop, the result says so.
  const gaps = toolProofGaps(result, resultFile);
  why.push(...gaps);
  const status = measured && judged ? (gaps.length ? "provisional" : "verified") : measured || judged ? "provisional" : "unverified";
  return { status, why };
}

// A required tool skipped is accepted only for these, at standard and thorough effort: it is
// not installed; it needs a person, none is present and it has no unattended path; or the
// brief says why the job needs otherwise, quoted after "brief:"; or, in an evaluation, the
// tool only makes and has no critic to run on what exists. Time and budget are not.
const ACCEPTED = /^\s*(not installed|needs a person|brief\s*:)/i;
// A part chosen from the registry may be met by the floor, its reason after "floor:" (a few lines of CSS do it).
const FLOOR = /^\s*floor\s*:\s*\S/i;
const LENIENT = new Set(["quick", "layout"]);
// The parts that make and judge the look, and what the person asked for by name, are
// required: each runs or is skipped for an accepted reason. The others serve the build when
// its work calls for them: the status line counts them, and the result is never invalid for
// one, so no tool is loaded, and no reason written, only to satisfy the record.
const CORE = new Set(["critique", "directions", "picture", "polish", "asked"]);
/** True when a routed tool must be accounted for in the result: a part that makes or judges the look, or one asked for. */
export const required = (routed) => CORE.has(routed.part);
// Of a required tool's commands, these are the review itself; its others are run when the
// work calls for them, and need no line.
const CORE_COMMANDS = new Set(["layout", "typeset", "critique", "polish"]);
// The brief's effort stands over the result's: a run cannot declare itself a lighter one.
const briefSays = (briefText, effort) => new RegExp(`effort\\W+${effort}\\b`, "i").test(briefText ?? "");
const words = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Whether the words are in the brief's Means or Reference line; a brief with neither line is not held to it. */
function gives(briefText, said) {
  const fields = readBrief(briefText);
  const lines = [fields.means, fields.reference].filter((line) => line !== undefined);
  return !lines.length || lines.some((line) => ` ${words(line)} `.includes(` ${said} `));
}

/** Why a skipped tool's reason is refused, or nothing. `briefText` checks a "brief:" quote and `row` "not installed". */
function refused(entry, effort, briefText, routed, mode) {
  const why = entry.skipped_why?.trim() ?? "";
  if (routed?.options && FLOOR.test(why)) return null;
  // A lenient effort counts only when the brief itself asks for it; a run cannot declare its own.
  if (LENIENT.has(effort) && (briefText === undefined || new RegExp(`effort\\W+${effort}\\b`, "i").test(briefText))) return null;
  if (/^evaluating\b/i.test(why)) return mode === "evaluate" ? null : "evaluating is accepted only when result.mode is evaluate";
  if (!ACCEPTED.test(why))
    return `skipped_why "${why}" is not accepted at ${effort} effort: start it with "not installed", "needs a person", "brief:" and its words`;
  if (/^not installed/i.test(why) && routed?.installed) return "it is installed";
  const quote = /^brief\s*:\s*(.*)$/is.exec(why)?.[1];
  if (quote !== undefined && briefText !== undefined) {
    const said = words(quote);
    if (said.split(" ").length < 4) return `a brief: reason quotes at least four of the brief's words, not "${quote}"`;
    if (!` ${words(briefText)} `.includes(` ${said} `)) return `the brief does not say "${quote}"`;
    // A tool that makes or judges the look is dropped only by what the brief withholds or names as the look.
    if (routed && required(routed) && !gives(briefText, said))
      return `"${quote}" is not in the brief's Means or Reference line: a word for less (lean, fast) never drops a tool that makes or judges the look`;
  }
  return null;
}

// What each routed row's receipt is: the file that shows the tool's work.
const RECEIPT = (row) =>
  row.part === "picture"
    ? "a screenshot of the picture with the answers to tools.md's picture questions"
    : row.options
      ? "the before and after pictures of what it changed"
      : "the file it wrote (its report, its detect or gate output)";

/**
 * The tool ledger held to its rules: a skip needs an accepted reason, and with a brief's
 * `routing` (routing.mjs) every required, installed tool is in the ledger and ran with its
 * receipt (a file beside the result, when `resultFile` is given) or was skipped for an
 * accepted reason. A part chosen from the registry is met by one of its options, or by the
 * floor with its reason. A tool that ran, required or not, names its receipt.
 */
export function toolProblems(result, routing, briefText, resultFile) {
  const effort = result.effort ?? "standard";
  const ledger = result.tools ?? [];
  const found = [];
  const seen = new Set();
  const locate = resultFile ? locator(resultFile) : null;
  for (const routed of routing?.tools ?? []) {
    const entry = ledger.find((e) => meets(e, routed));
    if (entry) seen.add(entry);
    if (!entry?.ran && !required(routed)) continue;
    if (!entry) {
      if (routed.installed) found.push(`routed tool ${routed.tool} not run: ${routed.why} (not in the ledger)`);
    } else if (entry.ran) {
      const pick = registryTool(entry.tool);
      if (routed.options && !(pick && routed.options.includes(pick.id)))
        found.push(`${routed.label}: ${entry.tool} is not one of its options here (${routed.options.join(", ")})`);
      // On a public page the deal of a direction is the tool's first job: its critic alone is not the tool having run.
      const deals = (c) => routing.surface === "public page" && routed.card?.commands?.find((m) => m.name === c)?.stage === "direction";
      const core = (c) => CORE_COMMANDS.has(c) || deals(c);
      for (const cmd of (routed.commands ?? []).filter((c) => core(c) && !entry.commands?.includes(c))) {
        const skip = entry.skipped_commands?.[cmd];
        const why = skip?.trim()
          ? refused({ skipped_why: skip }, effort, briefText, routed, result.mode)
          : `routed: ${routed.card?.commands?.find((m) => m.name === cmd)?.practice ?? cmd}`;
        if (why) found.push(`${routed.label}: command ${cmd} not run (${why})`);
      }
      if (!entry.receipt?.trim()) found.push(`${routed.label} ${entry.tool} has no receipt: ${RECEIPT(routed)}`);
      else if (locate && !locate(entry.receipt)) found.push(`${routed.label} ${entry.tool}: receipt ${entry.receipt} does not exist`);
    } else if (entry.skipped_why?.trim()) {
      // A page people open in a browser has its picture made by a picture tool, never by the floor.
      if (routed.part === "picture" && FLOOR.test(entry.skipped_why) && ["public page", "visited"].includes(routing.surface)) {
        found.push(`the picture is made by a picture tool on a ${routing.surface}, never the floor (${entry.skipped_why})`);
        continue;
      }
      const why = refused(entry, effort, briefText, routed, result.mode);
      if (why) found.push(`routed tool ${routed.tool} not run: ${routed.why} (${why})`);
    }
  }
  // A tool that ran is one the registry or an installed skill names: an unknown name proves nothing.
  for (const entry of ledger.filter((e) => e.ran && e.tool && !registryTool(e.tool) && !installedSkill(e.tool)))
    found.push(`${entry.tool} is not a tool the registry knows: name it by its id (route.mjs --tool <id>), or tell its part truly`);
  for (const entry of ledger) {
    if (seen.has(entry) || entry.ran || !entry.skipped_why?.trim()) continue;
    const why = refused(entry, effort, briefText, undefined, result.mode);
    if (why) found.push(`tool ${entry.tool} not run (${why})`);
  }
  return found;
}

/** With a brief, the end-of-build review ran: its trace's card has every required step done. */
// The tool each review step is run by (skills/pomeranian-review/references/full-pass.md).
const STEP_TOOL = {
  layout: "impeccable",
  type: "impeccable",
  critique: "impeccable",
  polish: "impeccable",
  finish: "make-interfaces-feel-better",
  motion: "review-animations",
};
const hasSkill = (tool) => installedSkill(tool);

/** A public page is measured with --page: the scroll sweep that reveals and checks every stop. */
export function sweepProblems(result, routing, resultFile) {
  if (routing?.surface !== "public page") return [];
  const record = readJson(locator(resultFile)(result.receipts?.measure));
  let how = [];
  try {
    how = JSON.parse(record?.how ?? "[]");
  } catch {
    // an unreadable record is unbacked() to report
  }
  return record && !how[5] ? ["a public page is measured with --page (the scroll sweep); the last measure ran without it"] : [];
}

export function reviewProblems(result, routing, resultFile) {
  if (!routing) return [];
  const trace = result.receipts?.review;
  if (!trace) return ["the end-of-build review never ran (skills/pomeranian-review; receipts.review names its trace)"];
  const at = locator(resultFile)(trace);
  if (!at) return [`receipts.review ${trace} does not exist`];
  const steps = lastSteps(at);
  // A step whose tool is installed is run, never skipped.
  const skippedInstalled = [...steps]
    .filter(([step, d]) => d.skipped && STEP_TOOL[step] && hasSkill(STEP_TOOL[step]))
    .map(([step, d]) => `review: ${step}: skipped while ${STEP_TOOL[step]} is installed (${d.skipped})`);
  if (skippedInstalled.length) return skippedInstalled;
  const { lines, open } = reviewCard(steps);
  return open ? lines.filter((l) => l.startsWith("✗")).map((l) => `review: ${l.slice(2)}`) : [];
}

/**
 * Coverage: what was walked out of how much, so a narrow run is seen at once. With a brief,
 * the result says it; what was left out is named in not_verified.
 */
export function coverageProblems(result, routing, briefText) {
  if (!routing || result.mode === "evaluate" || (LENIENT.has(result.effort) && briefSays(briefText, result.effort))) return [];
  const { walked, of } = result.coverage ?? {};
  if (!Number.isInteger(walked) || !Number.isInteger(of))
    return ["result.coverage is missing: how many screens or states were walked, out of how many"];
  if (walked > of) return [`result.coverage says ${walked} walked of ${of}`];
  if (walked < of && !result.not_verified?.length) return [`${walked} of ${of} were walked, and not_verified does not name the rest`];
  return [];
}

/** Every tool the run should account for: the ledger, then routed tools it leaves out, as not run. */
export function toolLedger(result, routing) {
  // Named as the table names it, so report.mjs counts "Taste" and design-taste-frontend as one.
  const named = (tool) => TABLE.find((row) => sameTool(tool, row))?.tool ?? tool;
  const ledger = (result.tools ?? []).map(({ tool, part, ran, skipped_why }) => ({
    tool: named(tool),
    part,
    ran,
    ...(ran ? {} : { skipped_why }),
  }));
  for (const routed of routing?.tools ?? [])
    if (!(result.tools ?? []).some((e) => meets(e, routed)))
      ledger.push({
        tool: routed.tool,
        part: routed.part,
        ran: false,
        skipped_why: routed.installed ? "not in the ledger" : "not installed",
      });
  return ledger;
}

/**
 * "tools 5/6 ran (skipped: emil-design-eng — not installed)", or that no ledger was kept;
 * "tools, guessed routing, …" when the brief had no Needs line to route by.
 */
export function toolSummary(ledger, guessed = false) {
  if (!ledger.length) return "no tool ledger";
  const skipped = ledger.filter((e) => !e.ran);
  const ran = `tools${guessed ? ", guessed routing," : ""} ${ledger.length - skipped.length}/${ledger.length} ran`;
  return skipped.length ? `${ran} (skipped: ${skipped.map((e) => `${e.tool} — ${e.skipped_why}`).join("; ")})` : ran;
}
