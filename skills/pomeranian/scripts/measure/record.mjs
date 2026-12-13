// What a measure run proved, kept where a caller can check it, and the one next step.
//
// Every run writes .pomeranian/measure-last.json in the folder it is run from: the address,
// the steps file and a hash of it, the exit code, the failing checks and a fingerprint of
// the project's files, so a later change to them is seen. A result that
// says it was measured points to this file, and result-check.mjs compares the two, so a
// "measured, 0 failing" is never only typed. A run that fails the same checks as the run
// before it, on the same page and steps, and no fewer times, says so: that is no
// progress, and the next round changes the approach or stops.

import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUTPUT = new Set([
  "node_modules",
  "dist",
  "build",
  "out",
  "target",
  "coverage",
  "test-results",
  "playwright-report",
  "venv",
  "__pycache__",
]);

/**
 * A fingerprint of the files under `folder`: a hash of each file's path, size and time of
 * last change, sorted. Every folder whose name starts with a dot, dependencies and what tools
 * write (builds, coverage, test reports) are left out, so a rebuild or the run record never
 * counts; the sources do. Over `cap` files, or a folder that cannot be read, gives null:
 * not fingerprinted.
 */
export function fingerprint(folder, cap = 50_000) {
  const lines = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      // Dot-files and folders (.gitignore, .git, .pomeranian) are housekeeping, not what is served.
      if (entry.name.startsWith(".") || (entry.isDirectory() && OUTPUT.has(entry.name))) continue;
      const at = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(at);
      else {
        const stat = lstatSync(at);
        lines.push(`${path.relative(folder, at).split(path.sep).join("/")}\t${stat.size}\t${stat.mtimeMs}`);
        if (lines.length > cap) throw new RangeError("too many files");
      }
    }
  };
  try {
    walk(folder);
  } catch {
    return null;
  }
  return createHash("sha256").update(lines.sort().join("\n")).digest("hex");
}

// Every failing item, counted across widths and states: 30 contrast failures down to one
// is progress even when the same check still fails.
const offendingOf = (report) =>
  report.widths.reduce(
    (n, { states }) =>
      n + Object.values(states).reduce((m, result) => m + Object.values(result.fail).reduce((k, items) => k + (items.length || 1), 0), 0),
    0,
  );

/** Each check the steps ran: the widths it ran at, and those where its state failed. */
function walkedOf(report, walked = {}) {
  const out = {};
  for (const { width, states } of report.widths)
    for (const name of walked[width]?.checks ?? []) {
      const check = (out[name] ||= { ran: [], failed: [] });
      check.ran.push(width);
      if (Object.keys(states[name]?.fail ?? {}).length) check.failed.push(width);
    }
  return out;
}

// Per width that failed: its failing states and the passes over the page (the keyboard, the
// sweep, --press, --film) that failed, which is all a recheck runs again in full.
function failedOf(report, passes = {}) {
  const out = {};
  for (const { width, states } of report.widths) {
    const failing = Object.keys(states).filter((state) => Object.keys(states[state].fail).length);
    if (failing.length) out[width] = { states: failing, passes: [...(passes[width] ?? [])] };
  }
  return out;
}

/**
 * What failed in the run before of this address, per width; else null. The flags may have
 * changed since (a scale corrected, a walk grown): a fix is still answered on what failed first.
 */
export function lastFailed(options) {
  const previous = readPrevious(recordFile());
  return sameSubject(previous, options) && previous.failed ? previous.failed : null;
}

// A check that fails this many runs in a row is not being fixed by measuring it again.
export const STUCK_AFTER = 3;
// A build that fails this many runs in a row, whatever fails each time, is handed over as it stands.
export const FAILING_RUNS = 5;

/** How many runs in a row each failing check has failed, counting this one. */
export function streaksOf(failing, previous, options) {
  const before = sameSubject(previous, options) ? (previous.streaks ?? {}) : {};
  return Object.fromEntries(failing.map((check) => [check, (before[check] ?? 0) + 1]));
}

const failingOf = (report) =>
  [...new Set(report.widths.flatMap(({ states }) => Object.values(states).flatMap((result) => Object.keys(result.fail))))].sort();

function readPrevious(file) {
  try {
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
  } catch {
    return null;
  }
}

const hashOf = (file) => (file && existsSync(file) ? createHash("sha256").update(readFileSync(file)).digest("hex") : null);
const recordFile = () => path.join(process.cwd(), ".pomeranian", "measure-last.json");

// What was measured, beside the address and the steps: a run at other widths or in dark
// is a different measurement, never "no progress". Every flag that changes what is checked
// or written belongs here, so a stricter run is never answered from a lighter one's record.
const howOf = (options) =>
  JSON.stringify([
    options.widths,
    options.dark,
    options.decision,
    options.press,
    options.scale,
    options.page,
    options.agentWalk,
    Boolean(options.axe),
    options.ready ?? null,
    options.har ?? null,
    hashOf(options.config ? path.resolve(options.config) : null),
  ]);
// The same subject measured again: the same address in the same colour scheme. Its other
// flags may be corrected between runs without the history of what failed being lost.
const sameSubject = (previous, options) =>
  previous?.url === options.url && Boolean(JSON.parse(previous.how ?? "[]")[1]) === Boolean(options.dark);

/** A run that stopped before measuring (exit 2) replaces the record, so an older one never stands in for it. */
export function recordStopped(reason) {
  try {
    mkdirSync(path.dirname(recordFile()), { recursive: true });
    // A run that could not start keeps the history of the build it could not measure.
    const { url, how, count, streaks, failingRuns, failed } = readPrevious(recordFile()) ?? {};
    const kept = { url, how, count, streaks, failingRuns, failed };
    writeFileSync(recordFile(), JSON.stringify({ at: new Date().toISOString(), exit: 2, states: 0, stopped: reason, ...kept }, null, 2));
  } catch {
    // Nothing to keep: the command itself is what failed.
  }
}

/**
 * The record of the last run when it was this same full measure, it passed, and no file of
 * the project has changed since; null otherwise. What passed is validated: the same
 * measure of the same files answers from its record.
 */
export function unchanged(options) {
  const previous = readPrevious(recordFile());
  if (!previous || previous.exit !== 0 || previous.recheck || previous.url !== options.url || previous.how !== howOf(options)) return null;
  if ((previous.steps?.sha256 ?? null) !== hashOf(options.steps ? path.resolve(options.steps) : null)) return null;
  const now = fingerprint(process.cwd());
  return now && now === previous.project?.fingerprint ? previous : null;
}

export const RECHECKED = "Next: what failed is fixed. Run the full measure once (--full): it is the proof the verdict needs.";

/** How many times this folder's subject has been measured, by the record; 0 before the first. */
export const measuredTimes = () => readPrevious(recordFile())?.count ?? 0;

/** Writes the run record and returns the line that says what to do next. */
export function recordRun(report, options, exit, walked, passes) {
  const file = recordFile();
  const steps = options.steps ? path.resolve(options.steps) : null;
  const previous = readPrevious(file);
  const record = {
    at: new Date().toISOString(),
    url: options.url,
    widths: options.widths,
    how: howOf(options),
    steps: steps && existsSync(steps) ? { file: steps, sha256: createHash("sha256").update(readFileSync(steps)).digest("hex") } : null,
    exit,
    // A recheck ran only the widths that had failed: an answer for the repair round, not the proof.
    recheck: options.recheck || undefined,
    failed: failedOf(report, passes),
    states: report.widths.reduce((n, { states }) => n + Object.keys(states).length, 0),
    fail: report.fail,
    warn: report.warn,
    walked: walkedOf(report, walked),
    failing: failingOf(report),
    // Kept across runs of one address: how often it was measured, and how long each check has failed.
    count: (sameSubject(previous, options) ? (previous.count ?? 0) : 0) + 1,
    streaks: streaksOf(failingOf(report), previous, options),
    // A recheck that passes proves nothing yet, so it does not end a run of failures; a passing full measure does.
    failingRuns: (sameSubject(previous, options) ? (previous.failingRuns ?? 0) : 0) * (exit || options.recheck ? 1 : 0) + (exit ? 1 : 0),
    offending: offendingOf(report),
    project: { folder: process.cwd(), fingerprint: fingerprint(process.cwd()) },
  };
  try {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(record, null, 2));
  } catch (error) {
    return `Next: the run record could not be written (${error.code || error.message}); say in the hand-over that it is missing.`;
  }
  const same =
    previous &&
    previous.url === record.url &&
    previous.steps?.sha256 === record.steps?.sha256 &&
    previous.how === record.how &&
    record.failing.length &&
    previous.failing?.join("\n") === record.failing.join("\n") &&
    !(record.offending < (previous.offending ?? record.offending));
  if (record.failingRuns >= FAILING_RUNS)
    return `Next: stop. This build has failed ${record.failingRuns} measures in a row. Hand it over now with what still fails as blockers (stopped_by: "no progress"): another round is the owner's call.`;
  if (same) return `Next: the same checks failed as in the run before (no progress). Change the approach, or stop and report them.`;
  const stuck = record.failing.find((check) => record.streaks[check] >= STUCK_AFTER);
  if (stuck)
    return `Next: stop measuring for "${stuck}": it has failed ${record.streaks[stuck]} runs in a row. Hand it over as a blocker (stopped_by: "no progress"), or change the approach once.`;
  // The repair round is pointed at the recheck here, where the failure is read, not only in the guide.
  // Every failing check in one round, then one measure: a measure after each fix is the slow way.
  if (record.fail)
    return record.failing.length > 1
      ? `Next: fix all ${record.failing.length} failing checks above, then run this once: it measures what failed first.`
      : `Next: fix "${record.failing[0]}", then run this again: it measures what failed first.`;
  if (options.recheck) return RECHECKED;
  if (!options.steps) return "Next: walk the journey with --steps, so every state is measured, not only the first.";
  return "Next: the review (pomeranian-review), sized to the change.";
}
