// What a measure run proved, kept where a caller can check it, and the one next step.
//
// Every run writes .pomeranian/measure-last.json in the folder it is run from: the address,
// the steps file and a hash of it, the exit code and the failing checks. A result that
// says it was measured points to this file, and result-check.mjs compares the two, so a
// "measured, 0 failing" is never only typed. A run that fails the same checks as the run
// before it, on the same page and steps, and no fewer times, says so: that is no
// progress, and the next round changes the approach or stops.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// Every failing item, counted across widths and states: 30 contrast failures down to one
// is progress even when the same check still fails.
const offendingOf = (report) =>
  report.widths.reduce(
    (n, { states }) =>
      n + Object.values(states).reduce((m, result) => m + Object.values(result.fail).reduce((k, items) => k + (items.length || 1), 0), 0),
    0,
  );

const failingOf = (report) =>
  [...new Set(report.widths.flatMap(({ states }) => Object.values(states).flatMap((result) => Object.keys(result.fail))))].sort();

function readPrevious(file) {
  try {
    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
  } catch {
    return null;
  }
}

const recordFile = () => path.join(process.cwd(), ".pomeranian", "measure-last.json");

// What was measured, beside the address and the steps: a run at other widths or in dark
// is a different measurement, never "no progress".
const howOf = (options) =>
  JSON.stringify([options.widths, options.dark, options.decision, options.press, options.scale, options.page, options.agentWalk]);

/** A run that stopped before measuring (exit 2) replaces the record, so an older one never stands in for it. */
export function recordStopped(reason) {
  try {
    mkdirSync(path.dirname(recordFile()), { recursive: true });
    writeFileSync(recordFile(), JSON.stringify({ at: new Date().toISOString(), exit: 2, states: 0, stopped: reason }, null, 2));
  } catch {
    // Nothing to keep: the command itself is what failed.
  }
}

/** Writes the run record and returns the line that says what to do next. */
export function recordRun(report, options, exit) {
  const file = recordFile();
  const steps = options.steps ? path.resolve(options.steps) : null;
  const record = {
    at: new Date().toISOString(),
    url: options.url,
    widths: options.widths,
    how: howOf(options),
    steps: steps && existsSync(steps) ? { file: steps, sha256: createHash("sha256").update(readFileSync(steps)).digest("hex") } : null,
    exit,
    states: report.widths.reduce((n, { states }) => n + Object.keys(states).length, 0),
    fail: report.fail,
    warn: report.warn,
    failing: failingOf(report),
    offending: offendingOf(report),
  };
  const previous = readPrevious(file);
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
  if (same) return `Next: the same checks failed as in the run before (no progress). Change the approach, or stop and report them.`;
  if (record.fail) return `Next: fix "${record.failing[0]}" first, then run the measure again.`;
  if (!options.steps) return "Next: walk the journey with --steps, so every state is measured, not only the first.";
  return "Next: the review (pomeranian-review), sized to the change.";
}
