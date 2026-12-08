// One state measured: wait out loading, read the laws, the modal focus, sample links and
// layout shift, then take the screenshot and the inventory.

import path from "node:path";
import { readInventory } from "./inventory.mjs";
import { modalState, walkModal } from "./probes/focus.mjs";
import { inPage } from "./probes/helpers.mjs";
import { pictureContrast } from "./pixels.mjs";
import { measureLaws } from "./probes/laws.mjs";
import { outboundHosts } from "./probes/public-page.mjs";
import { loadingPatterns } from "./limits.mjs";
import { busyProbe, takeShift } from "./probes/speed.mjs";
import { firstLine, push } from "./report.mjs";

const SAMPLE_LINKS = "a sample build links to an address outside the page: answer in the page, or name the host in --sample";

// axe-core's own findings at this state, under its rule names: serious and critical ones
// fail, the others warn. The source is the project's copy; a page it cannot run on says so.
async function axeFindings(page, source, result) {
  try {
    await page.evaluate(source);
    const found = await page.evaluate(() =>
      window.axe
        .run()
        .then(({ violations }) =>
          violations.map(({ id, impact, help, nodes }) => ({ id, impact, help, at: nodes.map((node) => node.target.join(" ")) })),
        ),
    );
    for (const { id, impact, help, at } of found) {
      const level = impact === "serious" || impact === "critical" ? "fail" : "warn";
      for (const where of at) push(result[level], `axe: ${help} (${id})`, where);
    }
  } catch (error) {
    push(result.warn, "axe was asked for and not run", firstLine(error));
  }
}

async function measureState(page, options, phone) {
  const { limits } = options;
  const result = await measureLaws(page, { decision: options.decision, phone, scale: options.scale, publicPage: options.page, limits });
  await pictureContrast(page, result);
  const shift = await page.evaluate(takeShift);
  const { trapped, walk } = await inPage(page, modalState);
  if (walk && !trapped.length) trapped.push(...(await walkModal(page)));
  if (trapped.length) result.fail["focus is outside the open modal"] = trapped;
  if (options.sample) {
    const allowed = options.sample.filter((host) => host !== "none");
    const outbound = await inPage(page, outboundHosts);
    const invented = outbound.filter((host) => !allowed.some((a) => host === a || host.endsWith(`.${a}`)));
    if (invented.length) result.fail[SAMPLE_LINKS] = invented;
  }
  if (options.axeSource) await axeFindings(page, options.axeSource, result);
  if (shift > limits.shiftFail) push(result.fail, `layout shift over ${limits.shiftFail} reaching this state`, shift.toFixed(3));
  else if (shift > limits.shiftWarn) push(result.warn, `layout shift over ${limits.shiftWarn} reaching this state`, shift.toFixed(3));
  else push(result.info, "layout shift reaching this state", shift.toFixed(3));
  return result;
}

/**
 * Waits while the page shows a sure sign of loading, up to --timeout, so a spinner that
 * clears after a press is waited out instead of failing the state. A sign that already
 * outlived one wait at this width (a live indicator that never clears) is not waited on
 * again, so it costs one timeout per width, not one per state.
 */
export async function settle(page, options, lingering) {
  const started = Date.now();
  for (;;) {
    const busy = await inPage(page, busyProbe, loadingPatterns(options.limits));
    const fresh = busy.sure.filter((sign) => !lingering.has(sign));
    if (!fresh.length || Date.now() - started >= options.timeoutMs) {
      await finiteAnimationsDone(page);
      return { busy, fresh, waited: Date.now() - started };
    }
    await page.waitForTimeout(250);
  }
}

/** Waits, up to 1.5 s, for entrances and exits to end, so a fade is never judged half-way.
 * Animations that loop forever are a scene's signature and are not waited on. A spring
 * run by a script (Motion, GSAP) is no Web Animation, so the sizes of the boxes that clip
 * must also hold still between two reads; positions are left out, so a marquee or a
 * parallax never holds the wait. */
async function finiteAnimationsDone(page, capMs = 1500) {
  const running = () =>
    document.getAnimations().filter((a) => {
      const end = a.effect?.getComputedTiming().endTime;
      return a.playState === "running" && Number.isFinite(end);
    }).length;
  const sizes = () => {
    const out = [];
    for (const el of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(el);
      if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
      const r = el.getBoundingClientRect();
      out.push(Math.round(r.width), Math.round(r.height));
      if (out.length > 1600) break;
    }
    return out.join(",");
  };
  const until = Date.now() + capMs;
  while (Date.now() < until && (await page.evaluate(running).catch(() => 0))) await page.waitForTimeout(100);
  let last = await page.evaluate(sizes).catch(() => "");
  while (Date.now() < until) {
    await page.waitForTimeout(100);
    const now = await page.evaluate(sizes).catch(() => "");
    if (now === last) return;
    last = now;
  }
}

// What the loading signs say about a state: declared loading, still loading after the
// wait (it fails, so it is retaken rather than judged from a picture the customer would
// never see settled), or a sign that lingers from an earlier state.
function judgeLoading(result, { busy, fresh, waited }, loading, lingering) {
  if (loading) {
    const signs = busy.sure.length + busy.likely.length;
    push(result.info, "a loading state, as declared", signs ? `${signs} loading sign(s) on screen` : "no loading sign on screen");
    return;
  }
  if (fresh.length) {
    result.fail[
      `still loading after ${(waited / 1000).toFixed(1)} s: wait for the answer (--ready, --timeout, or in the steps); a live indicator that never clears is declared with check(name, { loading: true })`
    ] = fresh;
    for (const sign of fresh) lingering.add(sign);
  }
  const known = busy.sure.filter((sign) => !fresh.includes(sign));
  if (known.length) result.warn["a loading sign that never cleared at an earlier state is still on screen"] = known;
  if (busy.likely.length) result.warn["looks like loading by its class name: check the picture"] = busy.likely;
  if (waited >= 500) push(result.info, "waited for loading to finish", `${(waited / 1000).toFixed(1)} s`);
}

// One picture per state per width, named after the state; two states with one file name
// each keep their own. The window by default, the cheapest picture for a model to read;
// the whole page with --full-shots, for judging what lies below the first screen.
async function saveShot(page, options, run, result, { width, state, midLoad }) {
  const slug =
    state
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "state";
  let file = path.join(options.shots, `${width}-${slug}.png`);
  for (let n = 2; run.shotFiles.has(file); n++) file = path.join(options.shots, `${width}-${slug}-${n}.png`);
  run.shotFiles.add(file);
  try {
    await page.screenshot({ path: file, fullPage: options.fullShots });
    run.shots.push({ width, state, file, midLoad });
    push(result.info, "screenshot", file);
  } catch (error) {
    push(result.fail, "the picture of this state could not be saved", firstLine(error));
  }
}

/** Everything done at one state: the laws, whether it settled, the screenshot and the inventory. */
// Each action's look in this state, kept per width for the walk's one-look check.
function keepLooks(run, width, state, result) {
  const looks = result.looks ?? [];
  delete result.looks;
  const seen = ((run.looks ||= {})[width] ||= new Map());
  for (const { key, label, look } of looks) {
    const kept = seen.get(key) ?? seen.set(key, { label, looks: new Map() }).get(key);
    if (!kept.looks.has(look)) kept.looks.set(look, state);
  }
}

/** One action, one look: across the walk at one width, an action shown two ways is warned. */
export function oneLookPerAction(report, run) {
  for (const { width, states } of report.widths) {
    // Two looks in one state are two controls that share a name; drift is a new look in a
    // later state.
    const drifted = [...(run.looks?.[width]?.values() ?? [])]
      .map(({ label, looks }) => {
        const all = [...looks];
        const at = all[0][1];
        return { label, looks: new Map([all[0], ...all.filter(([, state]) => state !== at)]) };
      })
      .filter(({ looks }) => looks.size > 1);
    if (!drifted.length) continue;
    states["as loaded"].warn["one action looks two ways across the walk (one action, one look)"] = drifted.map(({ label, looks }) => {
      const [[first, at], ...others] = [...looks];
      const parts = first.split("; ");
      // Only what differs, first look against each other one.
      const diffs = others.map(([look, state]) => {
        const changed = look.split("; ").flatMap((part, i) => (part === parts[i] ? [] : [`${parts[i]} → ${part}`]));
        return `${changed.join(", ")} ("${at}" → "${state}")`;
      });
      return `"${label}": ${diffs.join(" | ")}`;
    });
  }
}

export async function recordState(page, options, run, { width, phone, state, loading = false, settled = null }) {
  const lingering = (run.lingering[width] ||= new Set());
  const waited = loading
    ? { busy: await inPage(page, busyProbe, loadingPatterns(options.limits)), fresh: [], waited: 0 }
    : (settled ?? (await settle(page, options, lingering)));
  const result = await measureState(page, options, phone);
  keepLooks(run, width, state, result);
  judgeLoading(result, waited, loading, lingering);
  if (options.shots) await saveShot(page, options, run, result, { width, state, midLoad: Boolean(waited.fresh.length && !loading) });
  if (run.inventory) (run.inventory[width] ||= Object.create(null))[state] = await readInventory(page);
  return result;
}
