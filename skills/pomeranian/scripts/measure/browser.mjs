// The browser side: find Playwright, start a browser, and measure one width in its own
// context (the page as loaded, the keyboard pass, --press, the steps, paste), then load it
// once more with reduced motion on.

import { film } from "./film.mjs";
import { scrollSweep, tallPage } from "./sweep.mjs";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { forced, wasForced } from "./forced.mjs";
import { announceScript } from "./probes/announce.mjs";
import { keyboardPass, pasteBlocked, pressTracker } from "./probes/focus.mjs";
import { inPage, pageHelpers } from "./probes/helpers.mjs";
import { motionProbe } from "./probes/motion.mjs";
import { watchEmptyFlash } from "./probes/restraint.mjs";
import { pressToChange, watchLayoutShift } from "./probes/speed.mjs";
import { untriedControls } from "./probes/targets.mjs";
import { firstLine, push } from "./report.mjs";
import { recordState } from "./state.mjs";
import { walkSteps } from "./steps.mjs";

const SKILL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function loadPlaywright() {
  for (const root of [process.cwd(), SKILL_DIR].filter(existsSync)) {
    const require = createRequire(path.join(root, "noop.js"));
    for (const name of ["playwright", "playwright-core"]) {
      try {
        const found = require(name);
        if (found?.chromium) return found;
      } catch {
        // not installed here: try the next place
      }
    }
  }
  throw new Error("Playwright not found. Run `npm install` in this skill's folder.");
}

/** Why no browser started, and what to do: one that is not installed, or one this machine will not let run. */
export function launchFailure(error) {
  const said = String(error?.message ?? error);
  if (/Executable doesn't exist|playwright install/i.test(said))
    return `No browser is installed for the measure: run \`npx playwright install chromium\` in ${SKILL_DIR}, then measure again.`;
  return `A browser is installed and could not be started here: ${firstLine(error)}. A sandbox that forbids starting processes gives this: measure where a browser can run.`;
}

export async function launch(chromium) {
  let lastError;
  for (const options of [{}, { channel: "chrome" }, { channel: "chromium" }]) {
    try {
      // Software GL, so a page that draws with WebGL renders without a graphics card.
      return await chromium.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], ...options });
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(launchFailure(lastError));
}

const favicon = (address) => /\/favicon\.ico(\?|$)/.test(address || "");
// A failure forced on purpose, or the browser's own request for an icon, is not the page's fault.
const ignored = (page, address) => wasForced(page, address) || favicon(address);
// While requests are failed on purpose, the page logging that a request failed is handling it.
const networkLine = (page, text) =>
  forced.has(page) && /Failed to fetch|NetworkError|Load failed|net::ERR_|status (code )?5\d\d/i.test(text);

// Console errors and failed requests, kept for the report.
function watchErrors(page, consoleErrors, failedRequests) {
  page.on("console", (message) => {
    if (message.type() === "error" && !ignored(page, message.location()?.url) && !networkLine(page, message.text()))
      consoleErrors.add(message.text().slice(0, 140));
  });
  if (!failedRequests) return;
  page.on("pageerror", (error) => forced.has(page) || consoleErrors.add(String(error.message).slice(0, 140)));
  page.on("requestfailed", (request) => {
    if (!ignored(page, request.url())) failedRequests.add(`${request.url().slice(0, 100)} (${request.failure()?.errorText || "failed"})`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && !ignored(page, response.url()))
      failedRequests.add(`${response.url().slice(0, 100)} (${response.status()})`);
  });
}

// The context of one width. Steps wait on conditions in the page, which a strict script
// policy would refuse. A recorded answer is replayed, so a scenario that takes minutes is
// waited on once, when it was recorded; requests the recording does not hold go to the
// network. Presses are counted here, outside the page.
async function openContext(browser, options, { viewport, phone, steps, pressed }) {
  const colorScheme = options.dark ? "dark" : "light";
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    hasTouch: phone,
    isMobile: phone,
    bypassCSP: Boolean(steps),
    colorScheme,
  });
  if (options.har) await context.routeFromHAR(options.har, { notFound: "fallback" });
  await context.addInitScript(watchLayoutShift);
  await context.addInitScript(watchEmptyFlash);
  await context.exposeBinding("__pomeranianPress", (source, landed) => {
    pressed.count++;
    if (landed) pressed.landed.push(landed);
  });
  await context.exposeBinding("__pomeranianScripted", (source, what) => {
    pressed.scripted.push(String(what));
  });
  await context.addInitScript({ content: `(${pressTracker})((${pageHelpers})());` });
  await context.addInitScript({ content: announceScript(pageHelpers) });
  return context;
}

/**
 * Waits for the page to be ready before anything is measured. With --ready, the page must
 * show that element in time, or it fails and nothing is measured: a half-loaded page that
 * passes is worse than no measurement. Without it: network idle (capped, since many pages
 * poll) then --wait.
 */
async function waitUntilReady(page, options, loaded) {
  if (options.ready) {
    try {
      await page.locator(options.ready).first().waitFor({ state: "visible", timeout: options.timeoutMs });
    } catch {
      const why = `${options.ready} did not appear within ${options.timeoutMs / 1000} s (see the errors and requests below before waiting longer)`;
      push(loaded.fail, "the page was not ready, so nothing at this width was measured", why);
      return false;
    }
  } else {
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  }
  await page.waitForTimeout(options.settle);
  return true;
}

async function timePress(page, selector, loaded, { pressMs: limit, pressWarnMs: warn }) {
  const ms = await page.evaluate(pressToChange, selector);
  const key = `press "${selector}" to first change`;
  if (ms === -1) push(loaded.fail, key, "selector not found");
  else if (!Number.isFinite(ms)) push(loaded.fail, key, "nothing changed within 3 s");
  else if (ms > limit) push(loaded.fail, key, `${Math.round(ms)} ms (Doherty: ${limit} ms)`);
  else if (ms > warn) push(loaded.warn, key, `${Math.round(ms)} ms (INP is good under ${warn} ms)`);
  else push(loaded.info, key, `${Math.round(ms)} ms`);
}

// One of the passes over the page as loaded (the keyboard, the sweep, --press, --film).
// A recheck runs a pass again only if it failed last time; the run keeps which fail now.
async function pass(name, { run, width, states }, options, work) {
  const loaded = states["as loaded"];
  if (options.recheck && !options.failed[width].passes.includes(name)) return;
  const failing = Object.keys(loaded.fail).length;
  await work();
  if (Object.keys(loaded.fail).length > failing) (run.passes[width] ||= []).push(name);
}

async function keyboard(page, loaded) {
  const { missing, covered } = await keyboardPass(page);
  if (missing.length) loaded.fail["keyboard focus is not visible"] = missing;
  if (covered.length) loaded.fail["keyboard focus lands under a bar that stays put (scroll-padding, or room for the bar)"] = covered;
}

// Order within a width: the page as loaded, the keyboard pass, --press, the steps, then
// paste, run last on the state the walk ended in and reported there.
async function measureReady(page, options, steps, walk) {
  const { states, width, phone } = walk;
  const loaded = states["as loaded"];
  Object.assign(loaded, await recordState(page, options, walk.run, { width, phone, state: "as loaded" }));
  if (!phone) await pass("keyboard", walk, options, () => keyboard(page, loaded));
  // A page that scrolls is swept for what only scrolling shows, asked or not: see sweep.mjs.
  if (options.sweep || (await tallPage(page)))
    await pass("sweep", walk, options, async () => {
      await scrollSweep(page, loaded, options);
      // A smooth-scroll library ignores a jump back to the top: the journey starts from a fresh load.
      await page.reload({ waitUntil: "load", timeout: options.timeoutMs });
      await waitUntilReady(page, options, loaded);
    });
  if (options.press) await pass("press", walk, options, () => timePress(page, options.press, loaded, options.limits));
  if (options.film)
    await pass("film", walk, options, async () => {
      await film(page, loaded, options, width);
      // The filmed press may have left the page: the steps start from the address, not a reload.
      await page.goto(options.url, { waitUntil: "load", timeout: options.timeoutMs });
      await waitUntilReady(page, options, loaded);
    });
  loaded.untried = await inPage(page, untriedControls);
  const latest = steps ? await walkSteps(steps, { page, options, ...walk }) : "as loaded";
  const blocked = await page.evaluate(pasteBlocked);
  if (blocked.length) states[latest].fail["a field refuses paste (a password manager or a pasted code cannot fill it)"] = blocked;
}

// A second load with reduced motion on, and with the page's own script policy in force
// whatever the steps needed: nothing moves, nothing loops, and what the policy blocks
// is reported. Sampled once after load.
async function reducedMotionPass(browser, options, viewport, loaded, consoleErrors) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce", colorScheme: options.dark ? "dark" : "light" });
  if (options.har) await context.routeFromHAR(options.har, { notFound: "fallback" });
  const page = await context.newPage();
  watchErrors(page, consoleErrors, null);
  try {
    await page.goto(options.url, { waitUntil: "load", timeout: options.timeoutMs });
    if (options.ready) await page.locator(options.ready).first().waitFor({ state: "visible", timeout: options.timeoutMs });
    await page.waitForTimeout(Math.max(options.settle, 600));
    const moving = await inPage(page, motionProbe);
    if (moving.length) loaded.fail["still moving under reduced motion"] = moving;
  } catch (error) {
    push(loaded.fail, "page did not load with reduced motion on", firstLine(error));
  }
  await context.close();
}

/** Measures one width: every state, then the reduced-motion pass and the page's errors. */
export async function measureWidth(browser, width, options, steps, run) {
  const phone = width < 600;
  const viewport = { width, height: options.heights?.[width] ?? (phone ? 844 : 800) };
  const states = Object.create(null); // a state may be called anything, "constructor" included
  const loaded = (states["as loaded"] = { fail: {}, warn: {}, info: {} });
  const pressed = { count: 0, landed: [], scripted: [] };
  const context = await openContext(browser, options, { viewport, phone, steps, pressed });
  const page = await context.newPage();
  const consoleErrors = new Set();
  const failedRequests = new Set();
  watchErrors(page, consoleErrors, failedRequests);
  let ready = false;
  try {
    await page.goto(options.url, { waitUntil: "load", timeout: options.timeoutMs });
    ready = await waitUntilReady(page, options, loaded);
  } catch (error) {
    push(loaded.fail, "page did not load", firstLine(error));
  }
  // A page that never got ready is not measured, but its console errors and failed
  // requests are still reported below: they usually say why.
  if (!ready) run.unready = true;
  else
    await measureReady(page, options, steps, { states, width, phone, run, pressed }).catch((error) =>
      push(loaded.fail, "the measurement stopped", firstLine(error)),
    );
  await context.close();
  // A slow page (--ready) gets the reduced-motion pass at the first width that got ready
  // only, so its scenario is not waited on twice per width.
  if (ready && (!options.ready || !run.reducedDone)) {
    run.reducedDone = true;
    await reducedMotionPass(browser, options, viewport, loaded, consoleErrors);
  }
  const drawing = [...consoleErrors].filter((text) => /webgl|gpu|context lost/i.test(text));
  if (drawing.length) loaded.fail["the page could not draw, so what it draws was not measured"] = drawing;
  if (consoleErrors.size) loaded.fail["console errors"] = [...consoleErrors];
  if (failedRequests.size) loaded.fail["failed requests"] = [...failedRequests];
  return { states, ready };
}
