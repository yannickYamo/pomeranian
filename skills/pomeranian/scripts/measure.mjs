#!/usr/bin/env node
// pomeranian: measure a built page against the measurable laws.
//
//   node measure.mjs <url> [--widths 1280,390] [--steps <file.mjs>] [--scale 13,15,20,28]
//                          [--decision] [--press "<css selector>"] [--json] [--max 6] [--wait 800]
//                          [--ready "<css selector>"] [--timeout 30] [--shots <dir>] [--dark] [--page]
//                          [--sample <hosts|none>]
//                          [--inventory <file.json>] [--compare <before.json>] [--har <file.har>]
//                          [--summary <file.md>] [--axe]
//
// FAIL  a measurable law is broken (exit code 1).
// WARN  a craft rule looks broken; a person or a reviewer decides.
// INFO  a count worth reading.
//
// --steps  a module whose default export is `async ({ page, check, assert, firstErrorFocused,
//          width, phone }) => {}`. Drive the page with Playwright and call
//          `await check("name")` at each state to measure it there. Without it only the page
//          as loaded is measured. A state that is meant to show loading is declared:
//          `check("connecting", { loading: true })`. `assert(name, ok, detail)` fails the
//          state measured last when `ok` is false; `await firstErrorFocused(scope?)` asserts,
//          after a submit with an error, that focus is on the first invalid field of the
//          form (`scope` is a selector; by default the form holding the focused or last
//          pressed element). Shared walks live in scripts/fragments/. Steps are cumulative:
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
//          type scale and a slow entrance are its choice, a system face is not.
// --sample <hosts|none>  a sample or demo build: a link to any other host fails unless named
//          here (a licence, the docs), since an invented address sends the person nowhere.
// --har    replay a recorded answer (Playwright's routeFromHAR) so a slow scenario is
//          waited on once, when it was recorded, not on every run.
// --summary  the totals and each failing check, appended to a file as Markdown: in a build,
//          the file its own page reads (on GitHub, "$GITHUB_STEP_SUMMARY").
// --axe    also run axe-core at every state, if the project measure.mjs is run from has
//          it installed: serious and critical findings fail, the others warn. It is never
//          installed here; without it the report says axe was not run.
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
import { launch, loadPlaywright, measureWidth } from "./measure/browser.mjs";
import { compareInventories } from "./measure/inventory.mjs";
import { firstLine, print, push, summary, tally } from "./measure/report.mjs";
import { keepStepsCumulative } from "./measure/steps.mjs";

const VALUE_FLAGS = new Set([
  "widths",
  "press",
  "max",
  "wait",
  "steps",
  "scale",
  "ready",
  "timeout",
  "shots",
  "inventory",
  "compare",
  "har",
  "sample",
  "summary",
]);
const SWITCHES = new Set(["decision", "json", "dark", "help", "page", "axe"]);
const DEFAULT_TIMEOUT_S = 30;
const MAX_TIMEOUT_S = 3600;
const USAGE =
  'usage: node measure.mjs <url> [--widths 1280,390] [--steps <file.mjs>] [--scale 13,15,20] [--decision] [--press "<selector>"] [--dark] [--page] [--sample <hosts|none>] [--wait <ms>] [--max <n>] [--json]\n' +
  '                        [--ready "<selector>"] [--timeout <s>] [--shots <dir>] [--inventory <file.json>] [--compare <before.json>] [--har <file.har>] [--summary <file.md>] [--axe]\n' +
  "See optional/verify.md for what it checks and how to write a steps file.";

// The flags as written: `--name value`, `--name=value` or a switch; the first bare word is the url.
/** A whole number flag, or its default; anything else stops the run with the flag named. */
function count(value, fallback, name) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${name} takes a whole number, not "${value}"`);
  return n;
}

function readFlags(argv) {
  const flags = {};
  let url;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h") {
      flags.help = true;
      continue;
    }
    if (!arg.startsWith("--")) {
      // One address, and flags with two dashes: a stray word or `-steps` is never ignored.
      if (arg.startsWith("-") || url !== undefined) throw new Error(`unexpected argument ${arg}`);
      url = arg;
      continue;
    }
    const [name, inline] = arg.slice(2).split(/=(.*)/s);
    if (VALUE_FLAGS.has(name)) flags[name] = inline ?? argv[++i];
    else if (SWITCHES.has(name)) flags[name] = true;
    else throw new Error(`unknown flag --${name}`);
    if (flags[name] === undefined) throw new Error(`--${name} needs a value`);
  }
  return { url, flags };
}

function parseArgs(argv) {
  const { url, flags } = readFlags(argv);
  const numbers = (text) => String(text).split(",").map(Number);
  for (const name of ["widths", "scale"]) {
    if (flags[name] !== undefined && !numbers(flags[name]).every((n) => n > 0)) throw new Error(`--${name} needs numbers, as in 1280,390`);
  }
  const timeout = Number(flags.timeout ?? DEFAULT_TIMEOUT_S);
  if (!(timeout >= 1 && timeout <= MAX_TIMEOUT_S))
    throw new Error(`--timeout needs a number of seconds from 1 to ${MAX_TIMEOUT_S}, as in 120`);
  const hosts = (text) =>
    text
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
  return {
    url,
    widths: numbers(flags.widths ?? "1280,390"),
    scale: flags.scale ? numbers(flags.scale) : null,
    steps: flags.steps ?? null,
    press: flags.press ?? null,
    decision: Boolean(flags.decision),
    dark: Boolean(flags.dark),
    page: Boolean(flags.page),
    help: Boolean(flags.help),
    json: Boolean(flags.json),
    maxShown: count(flags.max, 6, "--max"),
    settle: count(flags.wait, 800, "--wait"),
    ready: flags.ready ?? null,
    timeoutMs: timeout * 1000,
    shots: flags.shots ?? null,
    inventory: flags.inventory ?? null,
    compare: flags.compare ?? null,
    har: flags.har ?? null,
    sample: flags.sample ? hosts(flags.sample) : null,
    summary: flags.summary ?? null,
    axe: Boolean(flags.axe),
  };
}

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

// axe-core as the project has it, or null: the project chose its version, and nothing is
// installed to get one.
function projectAxe() {
  try {
    return readFileSync(createRequire(path.join(process.cwd(), "package.json")).resolve("axe-core/axe.min.js"), "utf8");
  } catch {
    return null;
  }
}

// Everything that can be wrong with the command is found before the browser starts.
async function prepare(options) {
  options.axeSource = options.axe ? projectAxe() : null;
  let steps = null;
  if (options.steps) {
    steps = (await import(pathToFileURL(path.resolve(options.steps)).href)).default;
    if (typeof steps !== "function") throw new Error(`${options.steps} must export a default async function`);
  }
  const before = options.compare ? JSON.parse(readFileSync(options.compare, "utf8")) : null;
  if (options.compare && (!before || typeof before !== "object")) throw new Error(`${options.compare} is not an inventory`);
  if (options.har) checkRecording(options.har);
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
  if (options.shots) writeFileSync(path.join(options.shots, "shots.json"), JSON.stringify({ url: options.url, shots: run.shots }, null, 2));
  if (options.inventory && !run.unready)
    writeFileSync(options.inventory, JSON.stringify({ url: options.url, widths: run.inventory }, null, 2));
  else if (options.inventory)
    console.error(`--inventory: not written, since the page was not ready at every width; ${options.inventory} is unchanged`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help || !options.url) {
    (options.help ? console.log : console.error)(USAGE);
    return options.help ? 0 : 2;
  }
  const { steps, before } = await prepare(options);
  const run = {
    shots: [],
    shotFiles: new Set(),
    inventory: options.inventory || options.compare ? Object.create(null) : null,
    lingering: {},
    unready: false,
    reducedDone: false,
    walked: {},
  };
  const browser = await launch(loadPlaywright().chromium);
  const report = { url: options.url, stepped: Boolean(steps), widths: [], fail: 0, warn: 0 };
  try {
    for (const width of options.widths) report.widths.push({ width, ...(await measureWidth(browser, width, options, steps, run)) });
  } finally {
    await browser.close();
  }
  if (options.axe && !options.axeSource)
    push(report.widths[0].states["as loaded"].warn, "axe was asked for and not run", "axe-core is not installed in this project");
  if (before) compareInventories(report, before, run.inventory);
  if (steps && !run.unready) keepStepsCumulative(report, path.resolve(options.steps), run.walked);
  tally(report);
  run.report = report;
  writeFiles(options, run);
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else print(report, options.maxShown);
  return report.fail ? 1 : 0;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
