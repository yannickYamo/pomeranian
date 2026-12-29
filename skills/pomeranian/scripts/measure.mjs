#!/usr/bin/env node
// pomeranian: measure a built page against the measurable laws.
//
//   node measure.mjs <url | folder | page.html> [--widths 1280,390 | 1366x768] [--steps <file.mjs>] [--scale 13,15,20,28]
//                          [--decision] [--press "<css selector>"] [--json] [--max 6] [--wait 800]
//                          [--recheck] [--long]
//                          [--ready "<css selector>"] [--timeout 30] [--shots <dir>] [--dark] [--page] [--sweep]
//                          [--sample <hosts|none>]
//                          [--inventory <file.json>] [--compare <before.json>] [--har <file.har>]
//                          [--summary <file.md>] [--axe] [--config <file.json>]
//                          [--film "<css selector>"|scroll|pointer] [--film-fps 12] [--film-ms 1200]
//
// FAIL  a measurable law is broken (exit code 1).
// WARN  a craft rule looks broken; a person or a reviewer decides.
// INFO  a count worth reading.
//
// --steps  a module whose default export is `async ({ page, check, assert, firstErrorFocused,
//          answer, seen, width, phone }) => {}`. Drive the page with Playwright and call
//          `await check("name")` at each state to measure it there. Without it only the page
//          as loaded is measured. A state that is meant to show loading is declared:
//          `check("connecting", { loading: true })`. `assert(name, ok, detail)` fails the
//          state measured last when `ok` is false; `await firstErrorFocused(scope?)` asserts,
//          after a submit with an error, that focus is on the first invalid field of the
//          form (`scope` is a selector; by default the form holding the focused or last
//          pressed element). `await answer(selector)` fails the state measured last when
//          the answer the customer came for is outside the first view or covered by
//          another element, even one the pointer passes through. `await seen(selector)`,
//          after a press, fails that state when its result is outside the view as the walk
//          left it (never scrolled to the top) or covered. Shared walks live in
//          scripts/fragments/. Steps are cumulative:
//          the names of the checks and assertions each width walked are kept, per steps
//          file, in .pomeranian/steps-history.json under the folder measure.mjs is run
//          from, and one walked before and missing now is warned. To retire one on purpose,
//          delete its name from that file.
// --scale  the project's type sizes in px; any other size in use is reported.
// --max    how many examples are printed under each finding (6).
// --wait   how long, in ms, the page is left to settle before a state is read (800).
// --ready  nothing is measured until this element is visible; a page that never gets
//          there fails instead of being measured half-loaded. --timeout is in seconds.
// --shots  one screenshot per state per width, taken when that state was measured, with
//          shots.json listing them and whether each was still loading.
// --inventory / --compare  the figures, short labels, test hooks and control names of
//          every state, written to a file; compared with an earlier file, it reports what
//          went missing, so a redesign proves it lost nothing. Compare on the same data.
// --page   the page is a public page (landing, marketing, pricing, portfolio): a display
//          type scale and a slow entrance are its choice, a system face is not. Implies --sweep.
// --sweep  a page taller than a screen and a half is always scrolled top to end with real
//          wheel input: text a picture (image, canvas, video, drawing) is painted over at
//          any stop fails, as do the page's words running through the words of a clear bar
//          that stays put; an empty band filling most of a screen warns. This flag adds a
//          largest paint over 4 s, text unreadable over a moving picture, and a warning
//          when frames drop while it scrolls or while the pointer crosses the screen.
// --sample <hosts|none>  a sample or demo build: a link to any other host fails unless named
//          here (a licence, the docs), since an invented address sends the person nowhere.
// --har    replay a recorded answer (Playwright's routeFromHAR) so a slow scenario is
//          waited on once, when it was recorded, not on every run.
// --summary  the totals and each failing check, appended to a file as Markdown: in a build,
//          the file its own page reads (on GitHub, "$GITHUB_STEP_SUMMARY").
// --config  a project's own limits and loading words, as JSON; measure/limits.mjs lists them.
//          A limit taken from a standard can be made stricter, never looser.
// --axe    also run axe-core at every state, the project's own copy or else the one this skill
//          ships: serious and critical findings fail, the others warn. When neither can be
//          read, the report says axe was not run.
// --before  the baseline of an existing product, before any change: every state is read,
//          pictured and inventoried into .pomeranian/before/, with what any product could
//          have (emoji or stock icons, a gradient for a picture, cards alike, borrowed
//          words) and where a picture of its own would serve. Prints one sheet; exits 0.
// --after  the same reading once the work is done, kept in .pomeranian/after/, and compared
//          with the baseline: prints what was fixed and what is still open, and writes
//          proof.html, a before and after page with a slider and the measured numbers.
// --full   measure everything even when the run before failed. Without it, a run after a
//          failing one measures what failed first and stops there if it still fails.
// --recheck  a repair round: only the widths that failed in the run before are measured,
//          every state's laws again; the keyboard pass, the sweep, --press and --film run
//          only if they failed, and only what fails is pictured. The full run stays the proof.
// --long   print state by state, with the INFO and PASS lines. The default prints each
//          finding once, with where it shows.
// --film   film one movement (a press on the selector, one screen of scroll, or the
//          pointer crossing the screen and back) as a contact sheet, a frame every
//          1000/--film-fps ms for --film-ms; then the steps start again from the address.
//
// Order within a width: the page as loaded, the keyboard pass, --press, then the steps.
// Only what is on screen is compared for collisions, so a steps file scrolls to what
// matters below the fold. Shadow roots and frames are not entered.
//
// It reads the page as rendered, so it works for any stack. It needs Playwright
// (`playwright` or `playwright-core`, from the directory it is run in or from this skill
// after `npm install`) and a browser: Playwright's own if installed, else the system
// Chrome. Nothing is installed and nothing leaves the machine except the page's requests.
//
// This file reads the command line and runs the measurement; the code is in measure/:
// browser.mjs (one width), state.mjs (one state), steps.mjs (the walk), inventory.mjs,
// report.mjs, and probes/ (the laws, one module per family, run inside the page).

import { accessSync, appendFileSync, constants, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { keepBefore } from "./measure/before.mjs";
import { launch, loadPlaywright, measureWidth } from "./measure/browser.mjs";
import { compareInventories } from "./measure/inventory.mjs";
import { withConfig } from "./measure/limits.mjs";
import { AFTER_DIR, BEFORE_DIR, parseArgs, USAGE } from "./measure/options.mjs";
import { keepProof } from "./measure/proof.mjs";
import { lastFailed, measuredTimes, recordRun, recordStopped, unchanged } from "./measure/record.mjs";
import { addressOf, homeOf, located, onDisk, serveFolder } from "./measure/serve.mjs";
import { versionProblems } from "./version.mjs";
import { briefNotes } from "./measure/start.mjs";
import { firstLine, packet, print, push, summary, tally } from "./measure/report.mjs";
import { oneLookPerAction } from "./measure/state.mjs";
import { keepStepsCumulative } from "./measure/steps.mjs";

// A recording must be one Playwright can replay; say so plainly instead of a parse error.
// Requests it does not hold, including ones recorded on another address or port, go to
// the network.
function checkRecording(file) {
  if (!existsSync(file)) throw new Error(`--har: ${file} does not exist`);
  let entries;
  try {
    entries = JSON.parse(readFileSync(file, "utf8"))?.log?.entries;
  } catch (error) {
    throw new Error(`--har: ${file} is not a HAR recording (${firstLine(error)})`, { cause: error });
  }
  if (!Array.isArray(entries)) throw new Error(`--har: ${file} is not a HAR recording (no log.entries)`);
}

// axe-core as the project has it (the project chose its version), else the copy this skill
// ships with, or null when neither can be read.
function projectAxe() {
  for (const from of [path.join(process.cwd(), "package.json"), import.meta.url]) {
    try {
      return readFileSync(createRequire(from).resolve("axe-core/axe.min.js"), "utf8");
    } catch {
      // the next place, or none
    }
  }
  return null;
}

// Everything that can be wrong with the command is found before the browser starts.
async function prepare(options) {
  options.axeSource = options.axe ? projectAxe() : null;
  let steps = null;
  if (options.steps) {
    try {
      steps = (await import(pathToFileURL(path.resolve(options.steps)).href)).default;
    } catch (error) {
      // The loader's own words name no file ("Unexpected token ')'"): say which one could not be read.
      throw new Error(`${options.steps} could not be loaded: ${error.message.split("\n")[0]}`, { cause: error });
    }
    if (typeof steps !== "function") throw new Error(`${options.steps} must export a default async function`);
  }
  const before = options.compare ? JSON.parse(readFileSync(options.compare, "utf8")) : null;
  if (options.compare && (!before || typeof before !== "object")) throw new Error(`${options.compare} is not an inventory`);
  if (options.har) checkRecording(options.har);
  if (options.config) {
    let config;
    try {
      config = JSON.parse(readFileSync(options.config, "utf8"));
    } catch (error) {
      throw new Error(`--config: ${options.config} could not be read as JSON (${firstLine(error)})`, { cause: error });
    }
    options.limits = withConfig(config);
  }
  if (options.summary) {
    try {
      appendFileSync(options.summary, "");
    } catch (error) {
      throw new Error(`--summary: ${options.summary} cannot be written to (${error.code || error.message})`, { cause: error });
    }
  }
  if (options.shots) {
    try {
      mkdirSync(options.shots, { recursive: true });
      accessSync(options.shots, constants.W_OK);
    } catch (error) {
      throw new Error(`--shots: ${options.shots} cannot be written to (${error.code || error.message})`, { cause: error });
    }
  }
  return { steps, before };
}

// The files a run leaves: shots.json and the inventory. An inventory from a page that was
// not ready would be an empty baseline that every later compare passes against, so it is
// not written, and an earlier one is kept.
function writeFiles(options, run) {
  if (options.summary) appendFileSync(options.summary, summary(run.report));
  // A recheck pictures only what fails, so the full run's list of pictures stands.
  if (options.shots && !options.recheck)
    writeFileSync(path.join(options.shots, "shots.json"), JSON.stringify({ url: options.url, shots: run.shots }, null, 2));
  if (options.inventory && !run.unready)
    writeFileSync(options.inventory, JSON.stringify({ url: options.url, widths: run.inventory }, null, 2));
  else if (options.inventory)
    console.error(`--inventory: not written, since the page was not ready at every width; ${options.inventory} is unchanged`);
}

// The report as printed, kept beside the run's record.
const REPORT_FILE = path.join(".pomeranian", "measure-last.txt");
// Where the command was typed: a run kept in another folder says which.
const TYPED = process.cwd();

/**
 * Prints what `write` logs and keeps it in REPORT_FILE, named on the last line: a reader
 * who cut the output short (| tail, | head) reads the rest there, where measuring again
 * to see it costs minutes.
 */
function sayAndKeep(write) {
  const lines = [];
  const log = console.log;
  console.log = (...parts) => (lines.push(parts.join(" ")), log(...parts));
  try {
    write();
  } finally {
    console.log = log;
  }
  try {
    writeFileSync(REPORT_FILE, `${lines.join("\n")}\n`);
    console.log(`This report, whole: ${REPORT_FILE}${process.cwd() === TYPED ? "" : ` (in ${process.cwd()})`}`);
  } catch {
    // A folder that cannot be written keeps the printed report only.
  }
}

// A recheck runs only the widths that failed in the run before, and says which it left.
// With no such run to go by it is a full run. False when nothing had failed.
function narrowToFailed(options) {
  options.failed = lastFailed(options);
  if (!options.failed) {
    console.error("--recheck: no earlier run of this page measured this way, so this is a full run");
    options.recheck = false;
    return true;
  }
  options.passed = options.widths.filter((width) => !options.failed[width]);
  options.widths = options.widths.filter((width) => options.failed[width]);
  return options.widths.length > 0;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help || !options.url) {
    (options.help ? console.log : console.error)(USAGE);
    return options.help ? 0 : 2;
  }
  // A mixed or replaced install is said at once; the measure still runs, since it stands alone in a build.
  for (const problem of versionProblems(onDisk(options.url) ? located(options.url).root : process.cwd())) console.error(problem);
  options.url = addressOf(options.url);
  if (!onDisk(options.url) && !/^[a-z][a-z0-9+.-]*:/i.test(options.url)) {
    console.error(`measure: ${options.url} is not a folder or a page on this machine, nor an address (http://...). Nothing was measured.`);
    return 2;
  }
  // A folder, or a page in one, is served here for the length of the run.
  if (!onDisk(options.url)) return run(options);
  let served;
  try {
    served = await serveFolder(options.url);
  } catch (error) {
    if (error.code !== "SERVE_REFUSED") throw error;
    // No local server here: the page is read as a file, which serves a page that needs no
    // server (its data in the page, no module scripts); one that does says so as it fails.
    console.error(
      `${error.message}: measuring ${error.page} as a file. A page that fetches its data or loads module scripts fails this way; measure it where a local server is allowed, or at its dev server's address.`,
    );
    const typed = Object.fromEntries(["steps", "config", "compare"].map((key) => [key, options[key] && path.resolve(options[key])]));
    process.chdir(homeOf(located(options.url).root));
    return run({ ...options, ...typed, url: pathToFileURL(error.page).href });
  }
  if (served.built)
    console.error(
      `Measuring the build in ${path.relative(served.root, served.built.dir)}/, as a bundler builds this project.${served.built.stale ? " The source has changed since it was built: run the build, or this measures the page as it was." : ""}`,
    );
  // The record, the pictures and the baseline belong with the project: the run works from its
  // folder, with the files it was handed still found from where the command was typed.
  const typed = Object.fromEntries(["steps", "config", "compare"].map((key) => [key, options[key] && path.resolve(options[key])]));
  process.chdir(homeOf(served.root));
  try {
    return await run({ ...options, ...typed, url: served.url });
  } finally {
    await served.close();
  }
}

/** One command's work on an address: a recheck, the record's answer, or the measure. */
async function run(options) {
  if (options.recheck && !narrowToFailed(options)) {
    console.log("Nothing failed in the run before, so there is nothing to recheck. Run the full measure (--full).");
    return 0;
  }
  // Nothing is written by these, so the record can answer for them; a run that writes shots, a film or a summary measures.
  const same = wholeRun(options) && !options.shots && !options.film && !options.summary ? unchanged(options) : null;
  if (same) {
    console.log(
      `Unchanged: this measure passed at ${same.at} (${same.states} states, ${same.warn} warning(s)) and no file of the project has changed since. Nothing was measured again; --full forces it.`,
    );
    return 0;
  }
  const first = failedFirst(options);
  if (first) {
    const exit = await measure(first);
    if (exit) return exit;
    console.log("What failed in the run before now passes. The full measure follows.\n");
  }
  return measure(options);
}

/**
 * After a failing run, the next one measures what failed first and stops there if it
 * still fails: the answer to a fix comes in a fraction of the time, with no flag to
 * remember. `--full` skips it; so does a run whose output a program reads.
 */
const wholeRun = (options) => !(options.recheck || options.full || options.json || options.inventory || options.compare);

function failedFirst(options) {
  if (!wholeRun(options)) return null;
  const failed = lastFailed(options);
  const widths = failed ? options.widths.filter((width) => failed[width]) : [];
  if (!widths.length) return null;
  return { ...options, first: true, recheck: true, packet: true, failed, widths, passed: options.widths.filter((width) => !failed[width]) };
}

async function measure(options) {
  const { steps, before } = await prepare(options);
  const run = {
    shots: [],
    shotFiles: new Set(),
    inventory: options.inventory || options.compare ? Object.create(null) : null,
    lingering: {},
    unready: false,
    reducedDone: false,
    walked: {},
    passes: {},
  };
  const browser = await launch(loadPlaywright().chromium);
  const report = { url: options.url, stepped: Boolean(steps), widths: [], fail: 0, warn: 0, passed: options.passed };
  try {
    // One width at a time: side by side they slow each other, and the timed laws would fail on the load.
    for (const width of options.widths) report.widths.push({ width, ...(await measureWidth(browser, width, options, steps, run)) });
  } finally {
    await browser.close();
  }
  if (options.axe && !options.axeSource)
    push(
      report.widths[0].states["as loaded"].warn,
      "axe was asked for and not run",
      "axe-core could not be read from the project or the skill",
    );
  oneLookPerAction(report, run);
  if (before) compareInventories(report, before, run.inventory);
  if (steps && !run.unready) keepStepsCumulative(report, path.resolve(options.steps), run.walked);
  tally(report);
  run.report = report;
  writeFiles(options, run);
  // A page that did not load is not a baseline and proves nothing: what an earlier run kept stands.
  if (options.before && run.unready) {
    print(report, options.maxShown);
    console.log(`The page did not load, so no ${options.after ? "proof" : "baseline"} was written.`);
    return 1;
  }
  // A baseline is read, never judged: it is not a round of the build, so it is not recorded as one.
  if (options.before) {
    const sheet = keepBefore(report, process.cwd(), options.after ? AFTER_DIR : BEFORE_DIR);
    console.log(options.after ? keepProof(report, process.cwd(), BEFORE_DIR, AFTER_DIR) : sheet);
    return run.unready ? 1 : 0;
  }
  const exit = report.fail ? 1 : 0;
  // What failed first now passes: the full measure that follows is the one to read and to
  // record, so the history of what failed (and for how long) is kept for it.
  if (options.first && !exit) return exit;
  const next = recordRun(report, options, exit, run.walked, run.passes);
  if (options.json) console.log(JSON.stringify({ ...report, next }, null, 2));
  else
    sayAndKeep(() => {
      (options.packet ? packet : print)(report, options.maxShown);
      console.log(next);
      // A run that never routed its brief still reads, at its first measure, what it should have read first.
      if (measuredTimes() === 1) for (const note of briefNotes(process.cwd())) console.log(note);
    });
  return exit;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error.message);
  recordStopped(error.message);
  process.exitCode = 2;
}
