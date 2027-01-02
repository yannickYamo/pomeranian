// The steps walk: the `check`, `assert`, `firstErrorFocused`, `answer`, `seen` and `shows` a steps file is given,
// the presses and seconds of the walk to each state against its budget, and the history
// that keeps steps files cumulative.

import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { answerSeen } from "./probes/answer.mjs";
import { firstErrorFocus } from "./probes/focus.mjs";
import { inPage, REAL_PAGE } from "./probes/helpers.mjs";
import { firstLine, push } from "./report.mjs";
import { takeShift } from "./probes/speed.mjs";
import { recordState, settle } from "./state.mjs";

const SILENT =
  "a press changed the screen and nothing was announced: change a live region that is already on the page (role=status, role=alert), or move focus to the new content";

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

// How the walk reached this state, from what the page saw, not from how the steps file is
// written: a click no person made, and under --agent-walk a press on something with no
// role or no name, which an agent finding controls by role and name could not have made.
/** A state that passed last time, walked through in a recheck: its page probes are emptied, nothing is measured. */
async function passedBefore(page, loading) {
  await page.evaluate(
    (keep) => (window.__pomeranianPressTimes?.(), window.__pomeranianFocusLost?.(), window.__pomeranianSilent?.(keep)),
    loading,
  );
  // Its layout shift is taken too, or the next measured state would be charged with it.
  await page.evaluate(takeShift);
  return { fail: {}, warn: {}, info: {}, passedBefore: true };
}

// A press on a control that is disabled waits out its timeout: said as what it is.
const stoppedBy = (error) =>
  /not enabled|element is disabled/i.test(String(error?.message))
    ? "the steps pressed a control that is disabled"
    : "the steps file stopped";
const NO_OUTCOME =
  "the walk presses but asserts no outcome: each moment of the journey ends in shows() with what it must show, taken from the product's data";

// The first element a selector or locator names: found, seen, its text, and whether it is
// marked as the chosen one.
async function shownAt(page, target) {
  const all = typeof target === "string" ? page.locator(target) : target;
  if (!(await all.count())) return { found: false };
  const el = all.first();
  if (!(await el.isVisible())) return { found: true, hidden: true };
  const text = (await el.innerText()).replace(/\s+/g, " ").trim();
  const current = await el.evaluate((node) =>
    ["aria-current", "aria-selected", "aria-pressed", "aria-checked"].some((name) => {
      const value = node.getAttribute(name);
      return value && value !== "false";
    }),
  );
  return { found: true, text, current };
}

// What a moment of the journey must show, on the state measured last: the element (a
// selector or a locator) seen, its text holding each expected value (taken from the
// product's data, never from what the build shows), and with `current`, marked as the one
// chosen (aria-current, -selected, -pressed or -checked). A figure beside the wrong label
// or a marker on the wrong moment fails here.
function showsOf(page, walked, failOfLatest) {
  return async (selector, expected = [], { current = false } = {}) => {
    const wanted = [].concat(expected).map(String);
    walked.assertions.add(`shows ${selector}${wanted.length ? ` ${wanted.join(", ")}` : ""}${current ? " current" : ""}`);
    const got = await shownAt(page, selector);
    const fail = failOfLatest();
    const name = `shows ${selector}`;
    if (!got.found) push(fail, "a moment's outcome the steps name is not on the page", String(selector));
    else if (got.hidden) push(fail, "a moment's outcome is hidden", String(selector));
    else {
      // Compared without case: a style that shows text in capitals does not change it.
      const absent = wanted.filter((value) => !got.text.toLowerCase().includes(value.replace(/\s+/g, " ").trim().toLowerCase()));
      if (absent.length)
        push(
          fail,
          "a moment shows other values than the product's data",
          `${name}: expected ${absent.join(", ")}; shows "${got.text.slice(0, 80)}"`,
        );
      if (current && !got.current)
        push(fail, "a moment's chosen item is not marked as chosen", `${name}: no aria-current, -selected, -pressed or -checked`);
    }
  };
}

// A warning, not a failure: a headless browser drawing a live scene answers later than a device.
const SLOW_PRESS = (ms) => `a press took over ${ms} ms to its first change (Doherty; headless is slower than a device: try it on one)`;
const SCRIPTED = "the walk reached this state by a click no person made (a script's)";
const UNNAMED = "a press landed on something with no role or no name, which an agent cannot find";
function judgeHow(result, pressed, agentWalk) {
  const scripted = pressed.scripted.splice(0);
  const landed = pressed.landed.splice(0);
  if (scripted.length) push(agentWalk ? result.fail : result.warn, SCRIPTED, [...new Set(scripted)].join(", "));
  const unnamed = landed.filter((press) => !press.role || !press.name).map((press) => press.what);
  if (agentWalk && unnamed.length) result.fail[UNNAMED] = [...new Set(unnamed)];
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

// The check's name, and its budget where it has one: both go into the steps history.
function noteCheck(walked, name, budget) {
  walked.checks.add(name);
  if (budget.presses !== undefined || budget.seconds !== undefined) walked.budgets[name] = budget;
}

/**
 * Runs a steps file at one width, adding each state it checks to `states`.
 * @returns {Promise<string>} the name of the state the walk ended in
 */
export async function walkSteps(steps, { page, options, run, width, phone, states, pressed }) {
  const walked = (run.walked[width] = { checks: new Set(), assertions: new Set(), budgets: {} });
  const started = Date.now();
  let measuring = 0;
  let latest = "as loaded";
  const before = pressed.count;
  pressed.landed.length = 0;
  pressed.scripted.length = 0;
  await page.evaluate(() => (window.__pomeranianFocusLost?.(), window.__pomeranianSilent?.()));
  const check = async (name, { presses: pressBudget, seconds: secondsBudget, loading = false } = {}) => {
    noteCheck(walked, String(name), { presses: pressBudget, seconds: secondsBudget });
    let key = String(name);
    for (let n = 2; Object.hasOwn(states, key); n++) key = `${name} (${n})`; // a name used twice keeps both
    // The customer waits for loading too, so the wait counts in the walk's seconds.
    const settled = loading ? null : await settle(page, options, (run.lingering[width] ||= new Set()));
    // A recheck walks through a state that passed last time without measuring it again:
    // what passed is validated, and the full measure that ends the round reads it all.
    if (options.recheck && !options.failed?.[width]?.states.includes(key)) {
      measuring += settled?.still ?? 0;
      states[(latest = key)] = await passedBefore(page, loading);
      return;
    }
    // Read before the laws run: they mark the page, and a mark is not the page's answer.
    const slow = ((await page.evaluate(() => window.__pomeranianPressTimes?.())) ?? []).filter(({ ms }) => ms > options.limits.pressMs);
    const lost = (await page.evaluate(() => window.__pomeranianFocusLost?.())) ?? [];
    const silent = (await page.evaluate((keep) => window.__pomeranianSilent?.(keep), loading)) ?? [];
    const presses = pressed.count - before;
    // Waiting for a scroll to stop is the measure's care, not the customer's time.
    measuring += settled?.still ?? 0;
    const seconds = (Date.now() - started - measuring) / 1000;
    const from = Date.now();
    await page.waitForTimeout(250);
    const result = await recordState(page, options, run, { width, phone, state: key, loading, settled });
    judgeWalk(result, presses, seconds, { presses: pressBudget, seconds: secondsBudget });
    if (lost.length) result.fail["focus fell to the page after a press removed or disabled its control"] = lost;
    if (slow.length) result.warn[SLOW_PRESS(options.limits.pressMs)] = slow.map(({ what, ms }) => `${what}: ${ms} ms`);
    if (silent.length) result.fail[SILENT] = silent;
    judgeHow(result, pressed, options.agentWalk);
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
  // The answer the customer came for, on the state measured last: seen in the first view
  // and covered by nothing.
  const answer = async (selector) => {
    walked.assertions.add(`answer ${selector}`);
    const seen = await inPage(page, answerSeen, String(selector));
    const fail = states[latest].fail;
    if (!seen.found) push(fail, "the answer the steps name is not on the page", String(selector));
    else if (seen.hidden) push(fail, "the answer is hidden", seen.hidden);
    else {
      if (seen.outside) push(fail, "the answer is outside the first view", seen.outside);
      if (seen.covered) push(fail, "the answer is covered by another element", seen.covered);
    }
  };
  // The result of a press, on the state measured last: seen in the view as the walk left it,
  // never scrolled to the top, and covered by nothing.
  const seen = async (selector) => {
    walked.assertions.add(`seen ${selector}`);
    const at = await inPage(page, answerSeen, { selector: String(selector), here: true });
    const fail = states[latest].fail;
    if (!at.found) push(fail, "the result the steps name is not on the page", String(selector));
    else if (at.hidden) push(fail, "the result of the press is hidden", at.hidden);
    else {
      if (at.outside) push(fail, "the result of the press is outside the view", at.outside);
      if (at.covered) push(fail, "the result of the press is covered by another element", at.covered);
    }
  };
  const shows = showsOf(page, walked, () => states[latest].fail);
  const loaded = states["as loaded"];
  try {
    const by = options.agentWalk ? asAgent(page) : page;
    await steps({ page: by, check, assert, firstErrorFocused, answer, seen, shows, width, phone });
    if (Object.keys(states).length === 1) push(loaded.fail, "the steps file measured no state", "it never called check()");
    else if (!walked.assertions.size && pressed.count > before)
      push(loaded.warn, NO_OUTCOME, `${Object.keys(states).length - 1} state(s) walked`);
  } catch (error) {
    push(loaded.fail, stoppedBy(error), firstLine(error));
  }
  return latest;
}

const RAISED = "a walk budget is looser than an earlier run held it to: shorten the walk, or say in the hand-over why the budget changed";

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
 * under the steps file's path; a name walked before and missing now is warned, and so is a
 * walk budget looser than the tightest one the state has been held to. To retire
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
    // A budget raised after a walk went over it hides the extra presses: the tightest is kept.
    const held = before.budgets ?? {};
    const raised = [];
    for (const [name, budget] of Object.entries(now.budgets ?? {})) {
      const tightest = (held[name] ||= {});
      for (const unit of ["presses", "seconds"]) {
        if (budget[unit] === undefined) continue;
        if (tightest[unit] !== undefined && budget[unit] > tightest[unit])
          raised.push(`check "${name}": ${unit} ${tightest[unit]}, now ${budget[unit]}`);
        else tightest[unit] = budget[unit];
      }
    }
    if (Object.keys(held).length) before.budgets = held;
    if (raised.length) states["as loaded"].warn[RAISED] = raised;
    before.checks = [...new Set([...before.checks, ...now.checks])];
    before.assertions = [...new Set([...before.assertions, ...now.assertions])];
  }
  mkdirSync(path.dirname(historyFile), { recursive: true });
  writeFileSync(historyFile, JSON.stringify(history, null, 2));
}
