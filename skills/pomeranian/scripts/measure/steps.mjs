// The steps walk: the `check`, `assert` and `firstErrorFocused` a steps file is given,
// the presses and seconds of the walk to each state against its budget, and the history
// that keeps steps files cumulative.

import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { firstErrorFocus } from "./probes/focus.mjs";
import { inPage, REAL_PAGE } from "./probes/helpers.mjs";
import { firstLine, push } from "./report.mjs";
import { recordState, settle } from "./state.mjs";

const SILENT =
  "a press changed the screen and nothing was announced: change a live region that is already on the page (role=status, role=alert), or move focus to the new content";

// A state reached by script is not one a person can reach: lines of the steps file that
// fire events no one made, write into the page, or jump by address. Reading the page is
// fine. A line that must do it says why at its end: `// scripted: <reason>`.
const SHORTCUTS = [
  [/\.dispatchEvent\(/, "fires an event no one made"],
  [/\.(?:value|checked|selected|hidden|disabled|innerHTML|textContent)\s*=(?!=)/, "writes into the page"],
  [/\b(?:page|frame)\.goto\(/, "jumps by address"],
];
function shortcuts(file) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return [];
  }
  return text.split("\n").flatMap((line, i) => {
    if (/^\s*(\/\/|\*)/.test(line) || /\/\/ scripted: \S/.test(line)) return [];
    const found = SHORTCUTS.find(([pattern]) => pattern.test(line));
    return found ? [`line ${i + 1} ${found[1]}: ${line.trim().slice(0, 80)}`] : [];
  });
}

// With --agent-walk the steps reach every state as an agent would, by role and name: any
// other way to find or press a control stops the walk with the method named.
const AGENT_WAYS = new Set([
  "getByRole",
  "getByLabel",
  "getByText",
  "getByPlaceholder",
  "getByAltText",
  "getByTitle",
  "keyboard",
  "waitForTimeout",
  "waitForLoadState",
  "waitForURL",
  "url",
  "title",
  "reload",
  "goBack",
  "goForward",
  "context",
  "viewportSize",
  "route",
  "unroute",
  "on",
  "off",
]);
// The skill's own fragments still read the page underneath (inPage unwraps it).
const BY_POINT = new Set(["mouse", "touchscreen"]);
function asAgent(page) {
  return new Proxy(page, {
    get(target, name) {
      if (name === REAL_PAGE) return target;
      if (BY_POINT.has(name))
        throw new Error(`--agent-walk: page.${name} presses by position, not as an agent finds a control; use getByRole or getByLabel`);
      const value = Reflect.get(target, name);
      if (typeof value !== "function") return value;
      if (typeof name === "string" && !AGENT_WAYS.has(name))
        throw new Error(`--agent-walk: page.${name} is not a way an agent finds a control; use getByRole or getByLabel`);
      return value.bind(target);
    },
  });
}

// The walk to a state against its budget: presses and seconds from the start of the steps.
function judgeWalk(result, presses, seconds, { presses: pressBudget, seconds: secondsBudget }) {
  const walk = `${presses} press${presses === 1 ? "" : "es"}, ${seconds.toFixed(1)} s`;
  if (pressBudget !== undefined && presses > pressBudget)
    push(result.fail, "the walk to this state is over budget", `${walk}; budget ${pressBudget} presses`);
  else if (secondsBudget !== undefined && seconds > secondsBudget)
    push(result.fail, "the walk to this state is over budget", `${walk}; budget ${secondsBudget} s`);
  else push(result.info, "the walk to this state", walk);
}

/**
 * Runs a steps file at one width, adding each state it checks to `states`.
 * @returns {Promise<string>} the name of the state the walk ended in
 */
export async function walkSteps(steps, { page, options, run, width, phone, states, pressed }) {
  const walked = (run.walked[width] = { checks: new Set(), assertions: new Set() });
  // Seconds of the walk do not count the time spent measuring.
  const started = Date.now();
  let measuring = 0;
  let latest = "as loaded";
  const before = pressed.count;
  await page.evaluate(() => (window.__pomeranianFocusLost?.(), window.__pomeranianSilent?.()));
  const check = async (name, { presses: pressBudget, seconds: secondsBudget, loading = false } = {}) => {
    walked.checks.add(String(name));
    // The customer waits for loading too, so the wait counts in the walk's seconds.
    const settled = loading ? null : await settle(page, options, (run.lingering[width] ||= new Set()));
    const lost = (await page.evaluate(() => window.__pomeranianFocusLost?.())) ?? [];
    const silent = (await page.evaluate((keep) => window.__pomeranianSilent?.(keep), loading)) ?? [];
    const presses = pressed.count - before;
    const seconds = (Date.now() - started - measuring) / 1000;
    const from = Date.now();
    await page.waitForTimeout(250);
    let key = String(name);
    for (let n = 2; Object.hasOwn(states, key); n++) key = `${name} (${n})`; // a name used twice keeps both
    const result = await recordState(page, options, run, { width, phone, state: key, loading, settled });
    judgeWalk(result, presses, seconds, { presses: pressBudget, seconds: secondsBudget });
    if (lost.length) result.fail["focus fell to the page after a press removed or disabled its control"] = lost;
    if (silent.length) result.fail[SILENT] = silent;
    states[key] = result;
    latest = key;
    measuring += Date.now() - from;
  };
  // An assertion fails the state measured last, so a steps file checks, then asserts.
  const assert = (name, ok, detail = "") => {
    walked.assertions.add(String(name));
    if (!ok) push(states[latest].fail, "an assertion in the steps failed", detail ? `${name}: ${detail}` : String(name));
  };
  const firstErrorFocused = async (scope = null) => {
    const { ok, detail } = await inPage(page, firstErrorFocus, scope);
    assert("focus is on the first invalid field after the submit", ok, detail);
  };
  const loaded = states["as loaded"];
  try {
    const by = options.agentWalk ? asAgent(page) : page;
    await steps({ page: by, check, assert, firstErrorFocused, width, phone });
    if (Object.keys(states).length === 1) push(loaded.fail, "the steps file measured no state", "it never called check()");
    const short = options.steps ? shortcuts(options.steps) : [];
    if (short.length) loaded.warn["the walk reaches a state by script, not as a person would"] = short;
  } catch (error) {
    push(loaded.fail, "the steps file stopped", firstLine(error));
  }
  return latest;
}

function readHistory(historyFile, first) {
  if (!existsSync(historyFile)) return {};
  try {
    const history = JSON.parse(readFileSync(historyFile, "utf8"));
    if (!history || typeof history !== "object" || Array.isArray(history)) throw new Error("not an object");
    return history;
  } catch (error) {
    push(first.warn, "the steps history could not be read, so it was started afresh", `${historyFile}: ${firstLine(error)}`);
    return {};
  }
}

/**
 * A build's steps only grow: a fix round may add checks and assertions, never drop them, or
 * the regression they caught comes back unseen. The names each width walked are kept in
 * .pomeranian/steps-history.json in the folder measure.mjs is run from (the project),
 * under the steps file's path; a name walked before and missing now is warned. To retire
 * a step on purpose, delete its name from that file. A file that cannot be read is
 * warned and started afresh.
 */
export function keepStepsCumulative(report, file, walked) {
  // The folder and the file by their real paths: reached through a link, the key stays the same.
  const real = (at) => {
    try {
      return realpathSync(at);
    } catch {
      return at;
    }
  };
  const folder = real(process.cwd());
  file = real(file);
  const historyFile = path.join(folder, ".pomeranian", "steps-history.json");
  const history = readHistory(historyFile, report.widths[0].states["as loaded"]);
  const inside = path.relative(folder, file);
  const key = (inside.startsWith("..") ? file : inside).split(path.sep).join("/");
  const kept = (history[key] ||= {});
  for (const { width, states } of report.widths) {
    const now = walked[width];
    if (!now) continue;
    const before = (kept[width] ||= { checks: [], assertions: [] });
    const gone = [
      ...before.checks.filter((name) => !now.checks.has(name)).map((name) => `check "${name}"`),
      ...before.assertions.filter((name) => !now.assertions.has(name)).map((name) => `assert "${name}"`),
    ];
    if (gone.length) states["as loaded"].warn["steps an earlier run had are gone (steps files are cumulative)"] = gone;
    before.checks = [...new Set([...before.checks, ...now.checks])];
    before.assertions = [...new Set([...before.assertions, ...now.assertions])];
  }
  mkdirSync(path.dirname(historyFile), { recursive: true });
  writeFileSync(historyFile, JSON.stringify(history, null, 2));
}
