// pomeranian: the run's own record. Each command that moves a run appends one line to
// .pomeranian/run.jsonl in the project: what it did and when, nothing of the product's
// content. A hand-over is written from it, so what ran is known on any agent, with or
// without that agent's own session record.

import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const JOURNAL = path.join(".pomeranian", "run.jsonl");

/** Appends one step to the project's record. A project with no .pomeranian has no run to record, and a line that cannot be written stops nothing. */
export function noted(project, step, facts = {}, now = new Date()) {
  try {
    if (!existsSync(path.join(project, ".pomeranian"))) return false;
    appendFileSync(path.join(project, JOURNAL), `${JSON.stringify({ at: now.toISOString(), step, ...facts })}\n`);
    return true;
  } catch {
    return false;
  }
}

/** The record's steps in order; a line that is not a step is passed over. */
export function journal(project) {
  try {
    return readFileSync(path.join(project, JOURNAL), "utf8")
      .split("\n")
      .flatMap((line) => {
        try {
          const entry = JSON.parse(line);
          return entry?.step && entry.at ? [entry] : [];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}

const clock = (at, dated) => (dated ? `${String(at).slice(5, 10)} ` : "") + String(at).slice(11, 16);
const WORDS = {
  baseline: (e) => (e.read ? `the page as it was: ${e.failing} failing` : `the page could not be read${e.why ? ` (${e.why})` : ""}`),
  routed: (e) =>
    `${e.brief} routed: ${e.surface}, ${e.tools?.length ?? 0} tools${e.tools?.length ? ` (${e.tools.join(", ")})` : ""}${e.absent?.length ? `; ${e.absent.length} more asked for and not installed` : ""}`,
  lead: (e) => `the design lead briefed: ${e.lead}`,
  check: (e) => (e.measured ? (e.clean ? "clean" : "failing checks") : `not measured${e.why ? ` (${e.why})` : ""}`),
  scan: (e) => `${e.findings} finding(s)${e.absent?.length ? `; not run: ${e.absent.join(", ")}` : ""}`,
  seal: (e) => `the reader's answer sealed (${e.file})`,
  done: (e) => `the final measure: ${e.measured ? (e.clean ? "clean" : "failing checks") : "not measured"}`,
};

/**
 * The run since its last baseline, one line a step, a step repeated in a row said once with
 * its count and its last answer. Empty when nothing was recorded.
 */
export function told(entries) {
  const from = entries.map((e) => e.step).lastIndexOf("baseline");
  const run = entries.slice(Math.max(from, 0)).filter((e) => WORDS[e.step]);
  const lines = [];
  for (const entry of run) {
    const last = lines.at(-1);
    if (last?.step === entry.step && ["check", "scan"].includes(entry.step)) Object.assign(last, { entry, times: last.times + 1 });
    else lines.push({ step: entry.step, first: entry.at, entry, times: 1 });
  }
  // A run of one day shows the time; one that crossed a day shows the day too.
  const dated = new Set(run.map((e) => String(e.at).slice(0, 10))).size > 1;
  return lines.map(({ step, first, entry, times }) => {
    const when = times > 1 ? `${clock(first, dated)} to ${clock(entry.at, dated)}` : clock(entry.at, dated);
    const name = ["check", "scan"].includes(step) ? `${step}${times > 1 ? `, ${times} times, the last` : ""}: ` : "";
    return `- ${when} ${name}${WORDS[step](entry)}`;
  });
}
