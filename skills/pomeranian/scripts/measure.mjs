#!/usr/bin/env node
// pomeranian: measure a built page against the measurable laws.
//
//   node measure.mjs <url> [--widths 1280,390] [--steps <file.mjs>] [--scale 13,15,20,28]
//                          [--decision] [--press "<css selector>"] [--json] [--max 6] [--wait 800]
//                          [--ready "<css selector>"] [--timeout 30] [--shots <dir>]
//                          [--inventory <file.json>] [--compare <before.json>] [--har <file.har>]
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
//
// Order within a width: the page as loaded, the keyboard pass, --press, then the steps.
// Only what is on screen is compared for collisions, so a steps file scrolls to what
// matters below the fold. Shadow roots and frames are not entered.
//
// It reads the page as rendered, so it works for any stack. It needs Playwright
// (`playwright` or `playwright-core`, from the directory it is run in or from this skill
// after `npm install`) and a browser: Playwright's own if installed, else the system
// Chrome. Nothing is installed and nothing leaves the machine except the page's requests.

import { accessSync, constants, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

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
]);
const SWITCHES = new Set(["decision", "json", "dark", "help", "page"]);
const DOHERTY_MS = 400;
const DEFAULT_TIMEOUT_S = 30;
const MAX_TIMEOUT_S = 3600;

function parseArgs(argv) {
  const flags = {};
  let url;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h") {
      flags.help = true;
      continue;
    }
    if (!arg.startsWith("--")) {
      url ??= arg;
      continue;
    }
    const [name, inline] = arg.slice(2).split(/=(.*)/s);
    if (VALUE_FLAGS.has(name)) flags[name] = inline ?? argv[++i];
    else if (SWITCHES.has(name)) flags[name] = true;
    else throw new Error(`unknown flag --${name}`);
    if (flags[name] === undefined) throw new Error(`--${name} needs a value`);
  }
  const numbers = (text) => String(text).split(",").map(Number).filter(Boolean);
  for (const name of ["widths", "scale"]) {
    if (flags[name] !== undefined && !numbers(flags[name]).length) throw new Error(`--${name} needs numbers, as in 1280,390`);
  }
  const timeout = Number(flags.timeout ?? DEFAULT_TIMEOUT_S);
  if (!(timeout > 0 && timeout <= MAX_TIMEOUT_S))
    throw new Error(`--timeout needs a number of seconds from 1 to ${MAX_TIMEOUT_S}, as in 120`);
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
    maxShown: Number(flags.max ?? 6),
    settle: Number(flags.wait ?? 800),
    ready: flags.ready ?? null,
    timeoutMs: timeout * 1000,
    shots: flags.shots ?? null,
    inventory: flags.inventory ?? null,
    compare: flags.compare ?? null,
    har: flags.har ?? null,
    sample: flags.sample
      ? flags.sample
          .split(",")
          .map((h) => h.trim().toLowerCase())
          .filter(Boolean)
      : null,
  };
}

function loadPlaywright() {
  const roots = [process.cwd(), path.dirname(path.dirname(fileURLToPath(import.meta.url)))];
  for (const root of roots.filter(existsSync)) {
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
  throw new Error("Playwright not found. Run `npm install` in this skill's folder, or `npm i -D playwright-core` in the project.");
}

async function launch(chromium) {
  let lastError;
  for (const options of [{}, { channel: "chrome" }, { channel: "chromium" }]) {
    try {
      // Software GL, so a page that draws with WebGL renders without a graphics card.
      return await chromium.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], ...options });
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`No browser could be started: ${String(lastError?.message ?? lastError).split("\n")[0]}`);
}

// ---- runs inside the page: must not refer to anything outside itself -----------------------
function pageProbe({ decision, phone, scale, publicPage }) {
  const out = { fail: {}, warn: {}, info: {} };
  const add = (level, key, item) => {
    (out[level][key] ||= []).push(item);
  };

  const label = (el) => {
    if (!el?.tagName) return "?";
    let name = el.tagName.toLowerCase();
    if (el.id) name += `#${el.id}`;
    else if (typeof el.className === "string" && el.className.trim()) {
      name += `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}`;
    }
    const text = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 32);
    return text ? `${name} "${text}"` : name;
  };
  const visible = (el) => {
    if (!el.isConnected) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const srOnly = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return (r.width <= 1 && r.height <= 1) || cs.clipPath === "inset(50%)" || cs.clip === "rect(0px, 0px, 0px, 0px)";
  };

  // Colour: let the browser turn any colour space into sRGB bytes.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const colourCache = new Map();
  const rgba = (text) => {
    if (colourCache.has(text)) return colourCache.get(text);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = text;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const alpha = d[3] / 255;
    const value = alpha === 0 ? [0, 0, 0, 0] : [d[0], d[1], d[2], alpha];
    colourCache.set(text, value);
    return value;
  };
  const over = (top, bottom) => {
    const alpha = top[3] + bottom[3] * (1 - top[3]);
    if (alpha === 0) return [0, 0, 0, 0];
    const mix = (i) => (top[i] * top[3] + bottom[i] * bottom[3] * (1 - top[3])) / alpha;
    return [mix(0), mix(1), mix(2), alpha];
  };
  const luminance = ([r, g, b]) => {
    const f = (c) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (hi + 0.05) / (lo + 0.05);
  };
  // The colour an element sits on, or null when a picture or gradient is behind it.
  const ground = (el) => {
    let acc = [0, 0, 0, 0];
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const cs = getComputedStyle(node);
      if (cs.backgroundImage && cs.backgroundImage !== "none") return null;
      acc = over(acc, rgba(cs.backgroundColor));
      if (acc[3] >= 0.999) return acc;
    }
    return over(acc, [255, 255, 255, 1]);
  };

  // The part of a box that its scrolling or clipping ancestors let through. A run of text
  // is also cut by its own element (`self`), which a control's box is not.
  const clipped = (el, rect, self = false) => {
    const box = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    let escaped = !self && getComputedStyle(el).position === "fixed";
    for (let node = self ? el : el.parentElement; node && node !== document.body && !escaped; node = node.parentElement) {
      const cs = getComputedStyle(node);
      escaped = cs.position === "fixed"; // a fixed box is not clipped by what is above it
      if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
      const outer = node.getBoundingClientRect();
      box.left = Math.max(box.left, outer.left);
      box.top = Math.max(box.top, outer.top);
      box.right = Math.min(box.right, outer.right);
      box.bottom = Math.min(box.bottom, outer.bottom);
    }
    return { ...box, width: Math.max(0, box.right - box.left), height: Math.max(0, box.bottom - box.top) };
  };
  // The ancestor that cuts a line of text short, if any: one that hides its overflow and
  // does not scroll. A line's box is taller than its ink, so a sliver off the top or
  // bottom is not a cut.
  const cutBy = (el, line) => {
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const cs = getComputedStyle(node);
      const hides = (value) => value === "hidden" || value === "clip";
      const scrolls = (value) => value === "auto" || value === "scroll";
      if (scrolls(cs.overflowX) || scrolls(cs.overflowY)) return null;
      const outer = node.getBoundingClientRect();
      if (outer.width <= 1 && outer.height <= 1) return null; // hidden on purpose, for screen readers
      const acrossX = hides(cs.overflowX) && (line.right > outer.right + 2 || line.left < outer.left - 2);
      const slack = 0.25 * line.height;
      const acrossY = hides(cs.overflowY) && (line.bottom > outer.bottom + slack || line.top < outer.top - slack);
      if (acrossX || acrossY) return { node, ellipsis: acrossX && cs.textOverflow === "ellipsis", clamped: cs.webkitLineClamp !== "none" };
      if (cs.position === "fixed") return null;
    }
    return null;
  };
  // True when something filled lies between `el` and the ancestor it shares with `other`,
  // and covers the point where the two cross: a bar or a panel over what is under it.
  const filledUpTo = (el, other, x, y) => {
    for (let node = el; node && !node.contains(other); node = node.parentElement) {
      const cs = getComputedStyle(node);
      if (cs.backgroundImage === "none" && rgba(cs.backgroundColor)[3] <= 0.5) continue;
      // A fill in the normal flow is painted under all text; only a layer covers.
      if (cs.position === "static" && cs.transform === "none" && cs.opacity === "1") continue;
      const r = node.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
    }
    return false;
  };
  // Where two sets of boxes cross by more than `least` px each way, if they do.
  const crossOf = (boxesA, boxesB, least) => {
    for (const ra of boxesA) {
      for (const rb of boxesB) {
        const left = Math.max(ra.left, rb.left);
        const top = Math.max(ra.top, rb.top);
        const w = Math.min(ra.right, rb.right) - left;
        const h = Math.min(ra.bottom, rb.bottom) - top;
        if (w > least && h > least) return { x: left + w / 2, y: top + h / 2, w, h, ra, rb };
      }
    }
    return null;
  };
  const inside = (inner, outer) =>
    inner.left >= outer.left - 1 && inner.right <= outer.right + 1 && inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
  const within = (el, hit) => Boolean(hit) && (hit === el || el.contains(hit));

  // --- the document
  if (!document.documentElement.lang) add("fail", "page has no lang", "html");
  if (!document.title.trim()) add("fail", "page has no title", "head");
  if (!document.querySelector("meta[name=viewport]")) add("fail", "no viewport meta", "head");
  // A missing theme-color only leaves the browser's bar in its own colour: a warning. A dark
  // page that never says so gets light form controls, scrollbars and autofill: a failure.
  if (!document.querySelector("meta[name=theme-color]")) add("warn", "no theme-color meta", "head");
  const root = document.documentElement;
  const scheme = `${getComputedStyle(root).colorScheme} ${document.querySelector("meta[name=color-scheme]")?.content ?? ""}`;
  const pageGround = ground(document.body);
  if (pageGround && luminance(pageGround) < 0.1 && !/\bdark\b/.test(scheme)) {
    add("fail", "dark page without color-scheme: dark (form controls and scrollbars draw light)", "html");
  } else if (!/\b(light|dark)\b/.test(scheme)) add("warn", "color-scheme not set", "html");

  // A pointer target is a control or carries a control's role. A bare tabindex makes a
  // thing focusable (a scrolling pane, a term with a tip), which is not a press target.
  const control =
    "a[href],button,input,select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=switch],[role=checkbox],[role=radio]";

  // --- geometry
  const sideways = root.scrollWidth > innerWidth + 1;
  if (sideways) {
    const widest = [...document.querySelectorAll("body *")]
      .filter((el) => visible(el) && el.getBoundingClientRect().right > innerWidth + 1)
      .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)
      .slice(0, 4)
      .map(label);
    add("fail", "page scrolls sideways", `scrollWidth ${root.scrollWidth} > ${innerWidth}; widest: ${widest.join(" | ")}`);
  }
  // Past the edge. A page that clips its overflow (overflow-x: hidden or clip on html or
  // body) does not scroll sideways, but what runs past either edge (the left one on a
  // right-to-left page) is still cut. So is text in a box that scrolls without showing it:
  // no scrollbar, no role, no name.
  const scrollsOnPurpose = (node, cs) =>
    cs.scrollbarWidth !== "none" || node.hasAttribute("role") || node.hasAttribute("aria-label") || node.hasAttribute("aria-labelledby");
  const pastEdge = (el, rect, self) => {
    const shown = clipped(el, rect, self);
    // Wholly off screen is parked (a drawer, a slide), not cut.
    if (!sideways && shown.width > 0 && shown.left < innerWidth - 1 && shown.right > innerWidth + 1) return "right";
    if (!sideways && shown.width > 0 && shown.right > 1 && shown.left < -1) return "left";
    if (rect.right <= shown.right + 1) return null;
    for (let node = self ? el : el.parentElement; node && node !== document.body; node = node.parentElement) {
      const cs = getComputedStyle(node);
      if (cs.overflowX === "visible" || rect.right <= node.getBoundingClientRect().right + 1) continue;
      // A box that hides its overflow is the cut-off check's; one that scrolls is judged here.
      return (cs.overflowX === "auto" || cs.overflowX === "scroll") && !scrollsOnPurpose(node, cs) ? "box" : null;
    }
    return null;
  };
  const edge = { right: new Map(), left: new Map(), box: new Map() };
  const edgeWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const edgeRange = document.createRange();
  for (let node = edgeWalker.nextNode(); node; node = edgeWalker.nextNode()) {
    const el = node.parentElement;
    if (!node.textContent.trim() || !el || el.closest("script,style,noscript,template") || !visible(el) || srOnly(el)) continue;
    edgeRange.selectNodeContents(node);
    for (const line of edgeRange.getClientRects()) {
      const where = line.width > 1 && pastEdge(el, line, true);
      if (where && !edge[where].has(el)) edge[where].set(el, line);
    }
  }
  for (const el of document.querySelectorAll(control)) {
    if (!visible(el) || srOnly(el)) continue;
    const box = el.getBoundingClientRect();
    const where = pastEdge(el, box, false);
    if (where && !edge[where].has(el)) edge[where].set(el, box);
  }
  const pastScreen = "text or a control runs past the edge of the screen";
  for (const [el, r] of edge.right) add("fail", pastScreen, `${label(el)} to ${Math.round(r.right)} of ${innerWidth} px`);
  for (const [el, r] of edge.left) add("fail", pastScreen, `${label(el)} from ${Math.round(r.left)} px, left of the screen`);
  for (const [el] of edge.box) add("fail", "text wider than a box that scrolls without showing it (no scrollbar, role or name)", label(el));
  if (scrollY === 0) {
    for (const el of document.querySelectorAll("body *")) {
      if (el.children.length || !el.textContent.trim() || !visible(el) || srOnly(el)) continue;
      const fixed = getComputedStyle(el).position === "fixed";
      // A skip link is reached by the keyboard; a bar parked by a transform slides in.
      const skipLink = el.closest("a[href^='#'],button");
      let parked = false;
      for (let node = el; node && node !== document.body && !parked; node = node.parentElement) {
        parked = getComputedStyle(node).transform !== "none";
      }
      if (!fixed && !skipLink && !parked && el.getBoundingClientRect().bottom <= 0)
        add("fail", "content above the top cannot be reached", label(el));
    }
  }

  // --- interactive targets
  const targetSelector =
    'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=switch],[role=checkbox],[role=radio],[tabindex]:not([tabindex="-1"])';
  const targets = [...document.querySelectorAll(targetSelector)].filter((el) => visible(el) && !el.disabled && !srOnly(el));
  const hitArea = (el) => {
    const own = el.getBoundingClientRect();
    if (!el.matches("input[type=checkbox],input[type=radio]")) return own;
    const lab = el.closest("label") || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`));
    if (!lab || !visible(lab)) return own;
    const other = lab.getBoundingClientRect();
    const box = {
      left: Math.min(own.left, other.left),
      top: Math.min(own.top, other.top),
      right: Math.max(own.right, other.right),
      bottom: Math.max(own.bottom, other.bottom),
    };
    return { ...box, width: box.right - box.left, height: box.bottom - box.top };
  };
  const inlineInText = (el) =>
    el.matches("a") &&
    getComputedStyle(el).display.startsWith("inline") &&
    [...(el.parentElement?.childNodes ?? [])].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
  const accessibleName = (el) =>
    (el.getAttribute("aria-label") || "").trim() ||
    el.getAttribute("aria-labelledby") ||
    el.textContent.trim() ||
    el.getAttribute("title") ||
    el.getAttribute("alt") ||
    el.getAttribute("placeholder") ||
    el.querySelector?.('img[alt]:not([alt=""]),svg title,[aria-label]:not([aria-label=""])') ||
    el.labels?.length ||
    (el.matches("input[type=submit],input[type=button]") && el.value);

  const areas = [];
  let between24and44 = 0;
  for (const el of targets) {
    if (!accessibleName(el)) add("fail", "control has no accessible name", label(el));
    if (!el.matches(control)) continue;
    const r = hitArea(el);
    // A shape in a drawing is hit on its outline, which its box does not describe.
    if (el.ownerSVGElement) continue;
    // A link that wraps is pressed on its lines, not on the box around them. A checkbox
    // is compared by its own box: its label may hold a link of its own.
    const inline = getComputedStyle(el).display === "inline";
    const boxes = inline ? [...el.getClientRects()] : [el.getBoundingClientRect()];
    areas.push([el, boxes.map((box) => clipped(el, box)).filter((box) => box.width > 0 && box.height > 0)]);
    if (!inlineInText(el)) {
      if (r.width < 23.5 || r.height < 23.5) {
        add("fail", "target under 24x24 px", `${label(el)} is ${Math.round(r.width)}x${Math.round(r.height)}`);
      } else if (phone && (r.width < 43.5 || r.height < 43.5)) between24and44++;
    }
    const typed = el.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select");
    if (phone && typed && parseFloat(getComputedStyle(el).fontSize) < 16) {
      add("warn", "input text under 16 px zooms the page on iOS", label(el));
    }
  }
  if (phone && between24and44) add("info", "targets between 24 and 44 px on the phone width", String(between24and44));
  const compared = areas.slice(0, 400);
  if (areas.length > compared.length) add("info", "controls not compared for overlap (over 400)", String(areas.length - compared.length));
  for (let i = 0; i < compared.length; i++) {
    for (let j = i + 1; j < compared.length; j++) {
      const [a, boxesA] = compared[i];
      const [b, boxesB] = compared[j];
      if (a.contains(b) || b.contains(a)) continue;
      const crossing = crossOf(boxesA, boxesB, 2);
      if (!crossing) continue;
      const { x, y, w, h, ra, rb } = crossing;
      // Whichever is in front where they cross. It is not competing for the press when it
      // rides on a filled bar the other is scrolled under, or when it sits wholly inside
      // the other on purpose (a clear button in a field, a favourite on a card).
      const hit = document.elementFromPoint(x, y);
      const [front, behind, rf, rbehind] = within(a, hit) ? [a, b, ra, rb] : within(b, hit) ? [b, a, rb, ra] : [];
      if (!front || filledUpTo(front.parentElement, behind, x, y) || inside(rf, rbehind)) continue;
      add("fail", "two hit areas overlap", `${label(a)} and ${label(b)} by ${Math.round(w)}x${Math.round(h)}`);
    }
  }

  // --- text: contrast, size, cut-off, text on text, words above the fold
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const seen = new Set();
  const cutWarned = new Set();
  const sizes = new Map();
  const blocks = [];
  let unjudged = 0;
  let words = 0;
  let judged = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.trim();
    const el = node.parentElement;
    if (!text || !el || el.closest("script,style,noscript,template") || !visible(el) || srOnly(el)) continue;
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) continue; // text set to no size is not shown
    if (rgba(getComputedStyle(el).color)[3] === 0) continue; // nor is text with no ink
    const onScreen = box.top < innerHeight && box.bottom > 0 && box.left < innerWidth && box.right > 0;
    const chrome = el.closest("a,button,nav,label,th,select,option,code,pre,[role=tab],[role=menuitem]");
    if (onScreen && !chrome) words += (text.match(/[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ'’-]+/g) || []).length;
    if (onScreen) {
      // One box per line of the run, each cut to what its scrolling ancestors show.
      const lines = [...range.getClientRects()].map((r) => clipped(el, r)).filter((r) => r.width > 2 && r.height > 2);
      if (lines.length) blocks.push({ el, lines });
    }
    const cut = cutWarned.has(el) ? null : [...range.getClientRects()].map((line) => cutBy(el, line)).find(Boolean);
    if (cut) cutWarned.add(el);
    if (cut && !cut.ellipsis && !cut.clamped) add("warn", "text is cut off by its box", label(el));
    else if (cut?.ellipsis && !cut.node.title && !cut.node.getAttribute("aria-label")) {
      add("info", "text shortened with an ellipsis and no way to read the rest", label(el));
    }
    if (seen.has(el)) continue;
    seen.add(el);

    const cs = getComputedStyle(el);
    const size = Math.round(parseFloat(cs.fontSize) * 100) / 100;
    const drawn = el.closest("svg"); // a drawing's text scales with the drawing
    if (!drawn && !sizes.has(size)) sizes.set(size, label(el));
    if (size < 12 && !drawn) add("warn", "text under 12 px", `${label(el)} at ${size}px`);

    if (el.closest("[disabled],[aria-disabled=true]")) continue;
    const bg = ground(el);
    if (!bg) {
      unjudged++;
      continue;
    }
    let opacity = 1;
    for (let p = el; p && p.nodeType === 1; p = p.parentElement) opacity *= parseFloat(getComputedStyle(p).opacity);
    const ink = rgba(cs.color);
    const shown = over([ink[0], ink[1], ink[2], ink[3] * opacity], bg);
    const ratio = contrast(shown, bg);
    const large = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    const needed = large ? 3 : 4.5;
    judged++;
    if (ratio + 0.005 < needed) add("fail", "text contrast under WCAG AA", `${label(el)} is ${ratio.toFixed(2)}:1, needs ${needed}:1`);
  }
  // A page that drew nothing would pass every check below by having nothing to check.
  const pictures = [...document.querySelectorAll("img,canvas,svg,video")].filter(visible).length;
  const shadows = [...document.querySelectorAll("body *")].filter((el) => el.shadowRoot).length;
  if (shadows) add("info", "components with a shadow root, whose insides were not measured", String(shadows));
  if (!seen.size && !targets.length && !pictures && !shadows) {
    add("fail", "nothing rendered to measure", "no visible text, controls or pictures");
  }
  add("info", "measured", `${targets.length} controls, ${seen.size} text elements, ${judged} judged for contrast`);
  if (unjudged) add("info", "text on a picture or gradient (check contrast by eye)", String(unjudged));
  const budget = decision ? 150 : 250;
  add(words > budget ? "warn" : "info", `words of prose above the fold (budget ${budget})`, String(words));

  // Text on text: two runs of text whose boxes cross with nothing opaque between them.
  // Text scrolled out of a pane, or under a filled panel, is covered, not colliding.
  // A line's box is taller than its ink, so two lines set tight share a few pixels: only a
  // crossing deeper than a quarter of the taller line is a collision.
  const cross = (a, b) => {
    const at = crossOf(a.lines, b.lines, 3);
    return at && at.h > 0.25 * Math.max(at.ra.height, at.rb.height) ? at : null;
  };
  const texts = blocks.slice(0, 500);
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i];
      const b = texts[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const at = cross(a, b);
      if (!at) continue;
      // Whichever is painted in front where they cross. Under something else, neither is
      // seen there; on a filled panel of its own, the front one covers the other.
      const hit = document.elementFromPoint(at.x, at.y);
      const [front, behind] = within(a.el, hit) ? [a, b] : within(b.el, hit) ? [b, a] : [];
      if (!front || filledUpTo(front.el, behind.el, at.x, at.y)) continue;
      add("warn", "text sits on other text", `${label(a.el)} and ${label(b.el)}`);
    }
  }

  // A field's text is not a text node, so its size is read from the field.
  for (const el of targets) {
    if (!el.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select")) continue;
    const size = Math.round(parseFloat(getComputedStyle(el).fontSize) * 100) / 100;
    if (phone && size === 16) continue; // the size a phone field must have, whatever the scale
    if (!sizes.has(size)) sizes.set(size, label(el));
  }
  const used = [...sizes.keys()].sort((a, b) => a - b);
  if (scale) {
    const off = used.filter((size) => !scale.some((step) => Math.abs(step - size) < 0.26));
    for (const size of off) add("warn", "type size off the project's scale", `${size}px on ${sizes.get(size)}`);
  }
  const sizeLine = `${used.length}: ${used.join(", ")} px`;
  // A public page carries a display scale on purpose, so only a tool or an app is warned.
  add(!scale && !publicPage && used.length > 8 ? "warn" : "info", "distinct type sizes on the page (a scale has few)", sizeLine);

  const h1 = document.querySelector("h1");
  if (h1 && visible(h1)) {
    range.selectNodeContents(h1);
    const rows = new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 4)));
    add("info", "rows the main heading takes", String(rows.size));
  }

  // --- choices and emphasis on the first screen
  const firstScreen = targets.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.top < innerHeight && r.bottom > 0;
  });
  add("info", "choices on the first screen (Hick)", String(firstScreen.length));
  const loud = firstScreen.filter((el) => {
    if (!el.matches("button,a,[role=button],input[type=submit]")) return false;
    const fill = rgba(getComputedStyle(el).backgroundColor);
    if (fill[3] < 0.6) return false;
    const saturated = Math.max(fill[0], fill[1], fill[2]) - Math.min(fill[0], fill[1], fill[2]) > 60;
    const behind = el.parentElement && ground(el.parentElement);
    return saturated || (behind && contrast(fill, behind) > 10);
  });
  if (loud.length > 1) {
    const fills = new Set(loud.map((el) => getComputedStyle(el).backgroundColor));
    const names = loud.slice(0, 4).map(label).join(" | ");
    add(
      "warn",
      "more than one loud button on the first screen (Von Restorff: one primary)",
      `${loud.length} filled buttons in ${fills.size} fill(s): ${names}`,
    );
  } else add("info", "loud buttons on the first screen", String(loud.length));

  // --- images
  for (const img of document.querySelectorAll("img")) {
    if (!visible(img)) continue;
    if (!img.hasAttribute("alt")) add("fail", "image has no alt attribute", label(img));
    const reserved = img.getAttribute("width") || img.style.aspectRatio || getComputedStyle(img).aspectRatio !== "auto";
    if (!reserved) add("warn", "image without reserved size (layout shift)", label(img));
  }

  // --- jumps, loops and taps
  // A link to a part of the page lands that part under a sticky header unless the target
  // keeps a margin. Which bar is the header is a reading of its geometry, so a warning.
  const header = [...document.querySelectorAll("body *")].find((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== "sticky" && cs.position !== "fixed") return false;
    const r = el.getBoundingClientRect();
    return parseFloat(cs.top) <= 1 && r.top <= 1 && r.width >= innerWidth / 2 && r.height < innerHeight * 0.4 && visible(el);
  });
  if (header) {
    const covered = header.getBoundingClientRect().bottom;
    const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const short = new Set();
    for (const link of document.querySelectorAll("a[href^='#']")) {
      let target = null;
      try {
        target = document.getElementById(decodeURIComponent(link.getAttribute("href").slice(1)));
      } catch {
        // an id that is not valid percent-encoding cannot be a target
      }
      if (!target || header.contains(target)) continue;
      const margin = padding + (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
      if (margin < covered - 1) short.add(`#${target.id}: ${Math.round(margin)} of ${Math.round(covered)} px`);
    }
    for (const item of short) add("warn", "a link target lands under the sticky header (scroll-margin-top)", item);
  }
  // Loops off screen spend the battery on nothing; motion that plays on its own for longer
  // than 5 s needs a way to pause it (WCAG 2.2.2). A small loop (a spinner) or one in a
  // busy region is a loading sign, not autoplay. Whether a loop pauses when scrolled out
  // of view cannot be read from one state, so both are warnings.
  const seenOnScreen = (r) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const pauseControl = targets.some((el) => /\b(pause|stop|play)\b/i.test(`${el.getAttribute("aria-label") || ""} ${el.textContent}`));
  const offLoops = new Set();
  const autoplay = new Set();
  const looping = (el, long) => {
    const r = el.getBoundingClientRect();
    if (!seenOnScreen(r)) offLoops.add(label(el));
    else if (long && !pauseControl && r.width > 48 && r.height > 48 && !el.closest("[aria-busy=true],[role=progressbar],progress"))
      autoplay.add(label(el));
  };
  for (const animation of document.getAnimations()) {
    const el = animation.effect?.target;
    if (animation.playState !== "running" || animation.effect?.getComputedTiming?.().iterations !== Infinity) continue;
    if (el?.nodeType === 1 && visible(el)) looping(el, true);
  }
  for (const video of document.querySelectorAll("video")) {
    if (!video.paused && !video.ended && visible(video)) looping(video, !video.controls && (video.loop || !(video.duration <= 5)));
  }
  for (const item of offLoops) add("warn", "a loop plays off screen (pause it when out of view)", item);
  for (const item of autoplay) add("warn", "motion plays on its own with no pause control", item);
  // Every browser drops the tap delay once the viewport meta is set, which is failed above
  // when missing, so touch-action only stops a quick second tap from zooming: a count.
  if (phone) {
    const zoomable = targets.filter((el) => el.matches(control) && getComputedStyle(el).touchAction === "auto").length;
    if (zoomable) add("info", "controls without touch-action: manipulation (a quick second tap may zoom)", String(zoomable));
  }

  // --- stylesheets: motion craft
  const rootStyle = getComputedStyle(root);
  const resolve = (text, depth = 0) =>
    depth > 5
      ? text
      : text.replace(/var\(\s*(--[\w-]+)\s*(?:,([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (_match, name, fallback) =>
          resolve((rootStyle.getPropertyValue(name) || fallback || "").trim(), depth + 1),
        );
  const longest = (value) =>
    Math.max(
      0,
      ...String(value || "")
        .split(",")
        .map((part) => part.trim())
        .map((part) => (part.endsWith("ms") ? parseFloat(part) : part.endsWith("s") ? parseFloat(part) * 1000 : 0)),
    );
  const EASINGS = /^(ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|allow-discrete|normal)$/;
  // A shorthand written with var() leaves the longhands empty, so read the raw text then.
  const transitionOf = (style) => {
    const raw = style.getPropertyValue("transition");
    if (style.transitionDuration || !raw.includes("var(")) {
      // A longhand may itself be a token, as utility classes write it.
      return {
        property: resolve(style.transitionProperty),
        ms: longest(resolve(style.transitionDuration)),
        easing: resolve(style.transitionTimingFunction),
      };
    }
    const parts = resolve(raw)
      .split(/,(?![^(]*\))/)
      .map((part) => part.trim());
    const times = parts.map((part) => part.match(/(?:^|\s)(\d*\.?\d+m?s)(?=\s|$)/)?.[1]).filter(Boolean);
    const named = parts.map((part) => part.split(/\s+/).find((word) => /^[a-z-]+$/.test(word) && !EASINGS.test(word)));
    const easings = parts.map((part) => part.match(/(?:^|\s)(ease-in-out|ease-out|ease-in|ease|linear)(?=\s|$)/)?.[1] ?? "ease");
    return {
      property: named.some((name) => !name || name === "all") ? "all" : named.join(", "),
      ms: longest(times.join(",")),
      easing: easings.join(", "),
    };
  };

  const sheets = { unreadable: 0, hoverUngated: 0, hoverWeights: [], hasActive: false, hasReduced: false, hasMotion: false };
  const walk = (rules, context) => {
    for (const rule of rules) {
      if (rule instanceof CSSMediaRule) {
        const query = rule.conditionText || rule.media.mediaText;
        // Either branch of the query shows the page has decided what reduced motion gets;
        // only the reduce branch is excused from the motion rules.
        if (/prefers-reduced-motion/.test(query)) sheets.hasReduced = true;
        const reduced = /prefers-reduced-motion:\s*reduce/.test(query);
        walk(rule.cssRules, { hover: context.hover || /hover:\s*hover/.test(query), reduced: context.reduced || reduced });
      } else if (rule instanceof CSSImportRule) {
        if (rule.styleSheet) walk(rule.styleSheet.cssRules, context);
      } else if (rule instanceof CSSKeyframesRule) {
        sheets.hasMotion = true;
        for (const frame of rule.cssRules) {
          if (!/^(0%|from)$/.test(frame.keyText.trim())) continue;
          const start = `${frame.style.transform} ${frame.style.scale ? `scale:${frame.style.scale}` : ""}`;
          if (/scale(3d|X|Y)?\(\s*0(\.0+)?\s*[,)]/.test(start) || /scale:\s*0(\.0+)?(\s|$)/.test(start)) {
            add("warn", "animates from scale(0): start near 0.95 with opacity", `@keyframes ${rule.name}`);
          }
        }
      } else if (rule instanceof CSSStyleRule) {
        const selector = rule.selectorText || "";
        if (/:active/.test(selector)) sheets.hasActive = true;
        if (/:hover/.test(selector) && !context.hover) sheets.hoverUngated++;
        if (/:hover/.test(selector) && rule.style.fontWeight) sheets.hoverWeights.push([selector, rule.style.fontWeight]);
        const transition = transitionOf(rule.style);
        if (transition.ms > 0) {
          sheets.hasMotion = true;
          const where = selector.slice(0, 70);
          if (transition.property === "all" && !context.reduced) add("warn", "transition on all properties: name them", where);
          // A public page may take its time on an entrance; a tool answers inside 500 ms.
          if (transition.ms > 500 && !context.reduced)
            add(publicPage ? "info" : "warn", "transition longer than 500 ms", `${selector.slice(0, 60)} (${transition.ms} ms)`);
          if (/(^|,\s*)ease-in(\s*,|$)/.test(transition.easing)) add("warn", "ease-in on an interface transition: use ease-out", where);
        }
        const hiddenState = /:not\(|\[data-(starting|state|closed)|\.(enter|exit|closed|hidden)/.test(selector);
        if (hiddenState && /scale\(\s*0(\.0+)?\s*\)/.test(rule.style.transform)) {
          add("warn", "enters or leaves through scale(0)", selector.slice(0, 70));
        }
        if (rule.cssRules?.length) walk(rule.cssRules, context);
      } else if (rule.cssRules) {
        walk(rule.cssRules, context);
      }
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules, { hover: false, reduced: false });
    } catch {
      sheets.unreadable++; // a stylesheet from another origin cannot be read
    }
  }
  if (sheets.unreadable) add("info", "stylesheets from another origin that could not be read", String(sheets.unreadable));
  if (sheets.hasMotion && !sheets.hasReduced) add("warn", "page animates but has no prefers-reduced-motion rule", "stylesheets");
  if (!sheets.hasActive && targets.some((el) => el.matches("button,[role=button]"))) {
    add("warn", "no :active style anywhere: buttons give no press feedback", "stylesheets");
  }
  if (sheets.hoverUngated) add("info", ":hover rules not inside @media (hover: hover)", String(sheets.hoverUngated));
  // A weight that changes on hover widens the words and moves what is next to them: a
  // jump under the pointer, so it fails. Compared with the weight the control has at rest.
  const weight = (value) => ({ normal: 400, bold: 700 })[value] ?? (Number(value) || value);
  for (const [selector, written] of sheets.hoverWeights) {
    const hovered = resolve(written).trim();
    if (!hovered) continue; // a token this page never defines
    const rest = selector
      .split(/,(?![^(]*\))/)
      .filter((part) => part.includes(":hover"))
      .map((part) => part.replace(/:hover/g, "").trim())
      .filter((part) => part && !/[>+~]$/.test(part));
    let shifts = false;
    try {
      shifts = [...document.querySelectorAll(rest.join(","))].some(
        (el) => el.closest(control) && visible(el) && weight(getComputedStyle(el).fontWeight) !== weight(hovered),
      );
    } catch {
      // a selector this browser cannot read without its :hover is left alone
    }
    if (shifts) add("fail", "font weight changes on hover (the words jump)", `${selector.slice(0, 70)} → ${hovered}`);
  }

  // --- the look: a chosen typeface, the generated gradient, how many accent hues
  const unquote = (name) => name.trim().replace(/^["']|["']$/g, "");
  const SYSTEM_FACE =
    /^(system-ui|-apple-system|blinkmacsystemfont|segoe ui|roboto|helvetica( neue)?|arial|sans-serif|serif|monospace|ui-sans-serif|ui-serif|ui-monospace|times( new roman)?|courier( new)?)$/i;
  const served = new Set([...document.fonts].filter((face) => face.status === "loaded").map((face) => unquote(face.family).toLowerCase()));
  const faces = new Map();
  for (const el of document.querySelectorAll("h1,h2,h3,h4,p,li,td,th,button,a,label,span,div,code,small,strong,em")) {
    const own = [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (!own || !visible(el) || srOnly(el)) continue;
    const first = unquote(getComputedStyle(el).fontFamily.split(",")[0]);
    if (!faces.has(first)) faces.set(first, label(el));
  }
  for (const [face, where] of faces) {
    if (!SYSTEM_FACE.test(face) && !served.has(face.toLowerCase()))
      add("warn", "typeface named but not served by the page (customers see a fallback)", `${face} on ${where}`);
  }
  // A mono for data (times, codes, tags) is a choice; a system face for the words is not.
  const system = [...faces].filter(([face]) => SYSTEM_FACE.test(face) && !/mono|courier/i.test(face));
  if (publicPage && system.length)
    add(
      "warn",
      "public page set in a system face, not a chosen typeface",
      system.map(([face, where]) => `${face} on ${where}`).join(" | "),
    );
  add("info", "typefaces in use", [...faces.keys()].join(", ") || "none");

  const hsl = ([r, g, b]) => {
    const [R, G, B] = [r / 255, g / 255, b / 255];
    const max = Math.max(R, G, B);
    const min = Math.min(R, G, B);
    const l = (max + min) / 2;
    const d = max - min;
    if (!d) return [0, 0, l];
    const h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
    return [(h * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)), l];
  };
  const vivid = (colour) => {
    const value = rgba(colour);
    const [h, s, l] = hsl(value);
    return value[3] >= 0.6 && s >= 0.45 && l >= 0.2 && l <= 0.85 ? h : null;
  };
  // The tell is the default violet wash on a button, a headline or a large ground; a small
  // drawn shape in those colours is art, and is left to the eye.
  const screenArea = innerWidth * innerHeight;
  for (const el of document.querySelectorAll("body *")) {
    const cs = getComputedStyle(el);
    const image = cs.backgroundImage;
    if (!image.includes("gradient(") || !visible(el)) continue;
    const r = el.getBoundingClientRect();
    const textFill = (cs.backgroundClip || cs.webkitBackgroundClip) === "text";
    if (!textFill && !el.matches("button,a,[role=button]") && r.width * r.height < screenArea * 0.25) continue;
    const hues = (image.match(/(?:rgba?|hsla?|oklch|oklab|lch|lab|color)\([^()]*\)/g) || []).map(vivid).filter((h) => h !== null);
    const violet = hues.some((h) => h >= 250 && h <= 300);
    const blueOrPink = hues.some((h) => (h >= 190 && h < 250) || h > 300 || h < 15);
    if (violet && blueOrPink) add("warn", "the generated gradient: violet into blue or pink", label(el));
  }
  const accents = new Map();
  for (const el of targets) {
    const cs = getComputedStyle(el);
    for (const colour of [cs.backgroundColor, el.matches("a") ? cs.color : null]) {
      const h = colour ? vivid(colour) : null;
      if (h === null) continue;
      const bucket = Math.round(h / 30) % 12;
      if (!accents.has(bucket)) accents.set(bucket, label(el));
    }
  }
  if (accents.size > 2)
    add("warn", "controls in more than two accent hues (one accent, plus danger)", [...accents.values()].slice(0, 4).join(" | "));

  return out;
}

// Running animations that move something or never end. Runs inside the page.
function motionProbe() {
  const moving = /^(transform|translate|rotate|scale|top|left|right|bottom|width|height|inset.*|margin.*|offsetDistance|offsetPath)$/;
  const ignored = new Set(["offset", "easing", "composite", "computedOffset"]);
  const found = [];
  for (const animation of document.getAnimations()) {
    if (animation.playState !== "running") continue;
    const timing = animation.effect?.getComputedTiming?.() ?? {};
    const el = animation.effect?.target;
    const properties = new Set();
    for (const frame of animation.effect?.getKeyframes?.() ?? []) {
      for (const property of Object.keys(frame)) if (!ignored.has(property)) properties.add(property);
    }
    const moved = [...properties].filter((property) => moving.test(property));
    const endless = timing.iterations === Infinity;
    if (!moved.length && !endless) continue;
    const firstClass = typeof el?.className === "string" && el.className ? `.${el.className.trim().split(/\s+/)[0]}` : "";
    const tag = el ? el.tagName.toLowerCase() + (el.id ? `#${el.id}` : firstClass) : "?";
    const name = animation.animationName || animation.transitionProperty || "animation";
    found.push(`${tag}: ${name}${endless ? " (endless)" : ""}${moved.length ? ` moves ${moved.join(",")}` : ""}`);
  }
  return found;
}

// A layout-shift total kept on the page, so a state reached by steps can be read too.
function watchLayoutShift() {
  window.__dmShift = 0;
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__dmShift += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  } catch {
    // layout-shift entries are not supported in this browser
  }
}

const FOCUSABLE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])';

// How each tab stop looks where focus could show, and which one has focus. Runs inside the page.
function focusLooks(selector) {
  const stops = [...document.querySelectorAll(selector)]
    .filter((el) => !el.disabled && el.checkVisibility?.() && el.getBoundingClientRect().width > 0)
    .slice(0, 40);
  const look = (el) => {
    const cs = getComputedStyle(el);
    const outline = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 ? cs.outlineWidth + cs.outlineColor : "none";
    return [outline, cs.boxShadow, cs.borderColor, cs.backgroundColor, cs.textDecorationLine].join("|");
  };
  // A ring is often drawn by the wrapper around a field, so the wrapper is read too.
  const lookAround = (el) => look(el) + (el.parentElement ? `/${look(el.parentElement)}` : "");
  const active = document.activeElement;
  const index = stops.indexOf(active);
  const text = (active?.getAttribute("aria-label") || active?.textContent || "").trim().slice(0, 30);
  const name = index === -1 ? null : `${active.tagName.toLowerCase()}${active.id ? `#${active.id}` : ""} "${text}"`;
  return { looks: stops.map(lookAround), index, name };
}

async function invisibleFocus(page) {
  const before = await page.evaluate(focusLooks, FOCUSABLE);
  const missing = new Set();
  for (let i = 0; i < before.looks.length; i++) {
    await page.keyboard.press("Tab");
    const now = await page.evaluate(focusLooks, FOCUSABLE);
    if (now.index !== -1 && now.looks[now.index] === before.looks[now.index]) missing.add(now.name);
  }
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    scrollTo(0, 0);
  });
  return [...missing];
}

// Milliseconds from a press to the first change in the page; -1 when the selector is absent.
function pressToChange(selector) {
  const el = document.querySelector(selector);
  if (!el) return -1;
  return new Promise((resolve) => {
    const start = performance.now();
    const observer = new MutationObserver(() => {
      observer.disconnect();
      requestAnimationFrame(() => resolve(performance.now() - start));
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    el.click();
    setTimeout(() => {
      observer.disconnect();
      resolve(Infinity);
    }, 3000);
  });
}

// What on screen says the page is still loading. Sure signs: a busy region, a progress
// bar with no value (a meter with a value is not loading), a short "Loading…" line. A
// class name (skeleton, spinner) is only a likely sign: plenty of pages keep such a class
// on something finished. Runs inside the page.
function busyProbe() {
  const shown = (el) => {
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const name = (el) => {
    const text = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 32);
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${text ? ` "${text}"` : ""}`;
  };
  const sure = new Set();
  const likely = new Set();
  for (const el of document.querySelectorAll('[aria-busy="true"]')) if (shown(el)) sure.add(name(el));
  for (const el of document.querySelectorAll("progress:not([value])")) if (shown(el)) sure.add(name(el));
  for (const el of document.querySelectorAll('[role="progressbar"]:not([aria-valuenow])')) if (shown(el)) sure.add(name(el));
  // A short line that is only a loading message, with its ellipsis: "Updating…", "Loading data...".
  const message = /^(loading|updating|fetching|refreshing|syncing|connecting)\b[^.]{0,30}(…|\.\.\.)$/i;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.replace(/\s+/g, " ").trim();
    if (text.length <= 48 && message.test(text) && node.parentElement && shown(node.parentElement)) sure.add(name(node.parentElement));
  }
  const loadingClass = /(^|[-_])(skeleton|spinner|loader|loading)($|[-_])/i;
  for (const el of document.querySelectorAll("[class]")) {
    if (typeof el.className !== "string") continue;
    if (el.className.split(/\s+/).some((token) => loadingClass.test(token)) && shown(el)) likely.add(name(el));
  }
  return { sure: [...sure].slice(0, 20), likely: [...likely].slice(0, 20) };
}

// What a state says, for comparing before and after a redesign: every figure, every
// short label (where status words live), every test hook and every control's name.
// Read without touching the page: text is gathered from the text nodes a person can
// see, a line per block, so a unit restyled inline still reads "4.2 kg" and text
// hidden for screen readers only is left out. Whole page, not only the first screen.
// Runs inside the page.
function inventoryProbe() {
  const skipTags = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "TEXTAREA"]);
  const unseen = new Map();
  // Hidden for everyone, or only for screen readers (the usual 1 px clipped box).
  const hidden = (el) => {
    if (!el || el === document.body) return false;
    if (unseen.has(el)) return unseen.get(el);
    let result;
    if (skipTags.has(el.tagName)) result = true;
    else if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) result = true;
    else {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      result =
        (r.width <= 1 && r.height <= 1 && cs.overflow === "hidden") ||
        cs.clipPath === "inset(50%)" ||
        cs.clip === "rect(0px, 0px, 0px, 0px)" ||
        hidden(el.parentElement);
    }
    unseen.set(el, result);
    return result;
  };
  // The nearest ancestor that starts a line, as the browser lays text out.
  const blockOf = (el) => {
    let node = el;
    while (node && node !== document.body && getComputedStyle(node).display.startsWith("inline")) node = node.parentElement;
    return node || document.body;
  };
  const lines = [];
  let block = null;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || !node.textContent.trim() || hidden(parent)) continue;
    const here = blockOf(parent);
    if (here === block && lines.length) lines[lines.length - 1] += node.textContent;
    else lines.push(node.textContent);
    block = here;
  }

  // Dates and times are taken whole first ("2026-12-01", "6:05 PM", "18:29 UTC"), then
  // numbers: a sign only at the start of a word (so "ABC-19" is 19), any script's
  // digits, and a unit when a short word ends right after it ("4.2 kg"; "11,154 orders"
  // is a count).
  const clock =
    /\b\d{4}-\d{2}-\d{2}(?:[T ]\d{1,2}:\d{2}(?::\d{2})?)?(?:\s?(?:UTC|GMT|Z)\b)?|\b\d{1,4}[./]\d{1,2}[./]\d{1,4}\b|\b\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AaPp]\.?[Mm]\.?)?(?:\s?(?:UTC|GMT|Z)\b)?/g;
  const number = /(?:(?<![\p{L}\p{N}])[-−+])?\p{Nd}[\p{Nd},.]*(?:\s?(%|[\p{L}µ°Ω$€£¥][\p{L}µ°Ω/²³]{0,5}(?![\p{L}])))?/gu;
  const figures = [];
  const clocks = [];
  const words = [];
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    const rest = line.replace(clock, (match) => {
      clocks.push(match.trim());
      return " ";
    });
    for (const match of rest.matchAll(number))
      figures.push({ value: match[0].replace(/\s?(%|[^\p{Nd},.−+-].*)$/u, "").trim(), text: match[0].trim() });
    // A short label with letters may carry meaning (a status, a unit, a name). Prose is
    // left out: it is reworded on purpose.
    // Read with its dates and times taken out, so a clock that moved is not a new label.
    const label = rest.replace(/\s+/g, " ").trim();
    if (/\p{L}/u.test(label.replace(number, "")) && label.length <= 40) words.push(label.toLowerCase());
  }
  const hooks = [...document.querySelectorAll("[data-testid], [data-test-id], [data-test], [data-cy]")].map(
    (el) => el.getAttribute("data-testid") ?? el.getAttribute("data-test-id") ?? el.getAttribute("data-test") ?? el.getAttribute("data-cy"),
  );
  const names = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role="button"], [role="tab"]')]
    .filter((el) => !hidden(el))
    .map((el) => (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return { figures: figures.map((f) => f.text), values: figures.map((f) => f.value), clocks, words, hooks, names };
}

// What is in `before` and no longer in `after`, counting repeats: one of three equal
// figures gone is still reported.
function missingFrom(before = [], after = []) {
  const left = new Map();
  for (const item of after) left.set(item, (left.get(item) || 0) + 1);
  const missing = [];
  for (const item of before) {
    if (left.get(item)) left.set(item, left.get(item) - 1);
    else missing.push(item);
  }
  return missing;
}

// The number of a figure without its unit: "4.2 kg" is 4.2. The same rule as in the page.
const valueOf = (text) => text.replace(/\s?(%|[^\p{Nd},.−+-].*)$/u, "").trim();

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// A label merged into a longer one ("peak" into "peak 18:29") was kept, in any script.
const keptInside = (word, after) =>
  after.some((line) => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(word)}($|[^\\p{L}\\p{N}])`, "u").test(line));

const push = (bucket, key, item) => {
  (bucket[key] ||= []).push(item);
};

async function measureState(page, options, phone) {
  const result = await page.evaluate(pageProbe, { decision: options.decision, phone, scale: options.scale, publicPage: options.page });
  const shift = await page.evaluate(() => {
    const total = window.__dmShift || 0;
    window.__dmShift = 0;
    return total;
  });
  const { trapped, walk, outbound } = await page.evaluate(() => {
    const seen = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
    };
    // An open modal owns the keyboard: focus left behind it types into what the person cannot see.
    const modals = [
      ...document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], dialog'),
    ].filter((d) => (d.tagName !== "DIALOG" || d.matches(":modal")) && seen(d));
    const active = document.activeElement;
    const describe = (el) =>
      el
        ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""} "${(el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30)}"`
        : "nothing";
    const trapped =
      modals.length && !modals.some((d) => d.contains(active)) ? [`focus is on ${describe(active)}, outside ${describe(modals[0])}`] : [];
    // A dialog drawn over a scrim (a fixed layer over most of the window that dims or blurs it)
    // is modal to the eye, whatever its attributes: it is walked with Tab below.
    const scrims = [...document.querySelectorAll("body *")].filter((el) => {
      const st = getComputedStyle(el);
      if (st.position !== "fixed" || !seen(el)) return false;
      const r = el.getBoundingClientRect();
      if (r.width * r.height < 0.9 * innerWidth * innerHeight) return false;
      const tint = st.backgroundColor.match(/[\d.]+/g);
      const alpha = tint ? (tint.length > 3 ? Number(tint[3]) : 1) : 0;
      return (alpha > 0.05 && alpha < 1) || (st.backdropFilter && st.backdropFilter !== "none");
    });
    const overScrim = scrims.length
      ? [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter(
          (d) => seen(d) && !scrims.some((sc) => sc.contains(d)),
        )
      : [];
    const walkable = [...new Set([...modals, ...overScrim])];
    walkable.forEach((d, i) => d.setAttribute("data-pomeranian-modal", String(i)));
    const outbound = [...document.querySelectorAll("a[href]")].flatMap((a) => {
      const href = a.getAttribute("href");
      if (/^(mailto|tel):/i.test(href)) return [href.split("?")[0]];
      try {
        const u = new URL(href, location.href);
        return /^https?:$/.test(u.protocol) && u.host !== location.host ? [u.host] : [];
      } catch {
        return [];
      }
    });
    return { trapped, walk: walkable.length, outbound: [...new Set(outbound)] };
  });
  // Tab and Shift+Tab through an open modal, with a pause for focus guards, then put focus
  // back where it was. Tab is not a press, so the walk's budget is untouched.
  if (walk && !trapped.length) {
    await page.evaluate(() => (window.__pomeranianTabFrom = document.activeElement));
    const inside = () =>
      page.evaluate(() => [...document.querySelectorAll("[data-pomeranian-modal]")].some((d) => d.contains(document.activeElement)));
    for (let i = 0; i < 24 && !trapped.length; i++) {
      await page.keyboard.press(i < 12 ? "Tab" : "Shift+Tab");
      await page.waitForTimeout(60);
      // A focus guard (a hidden, zero-size sentinel a modal puts on each side) hands focus
      // back on its own: wait while focus sits on one, up to 300 ms.
      for (let t = 0; t < 6; t++) {
        const onGuard = await page.evaluate(() => {
          const a = document.activeElement;
          if (!a || a === document.body) return false;
          const r = a.getBoundingClientRect();
          return a.getAttribute("aria-hidden") === "true" || (r.width <= 1 && r.height <= 1);
        });
        if (!onGuard) break;
        await page.waitForTimeout(50);
      }
      if (!(await inside()))
        trapped.push(
          await page.evaluate((n) => {
            const a = document.activeElement;
            return `after ${n} ${n === 1 ? "press" : "presses"} of Tab focus reached ${a ? a.tagName.toLowerCase() : "nothing"} "${(a?.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30)}" behind the open dialog`;
          }, i + 1),
        );
    }
    await page.evaluate(() => {
      document.querySelectorAll("[data-pomeranian-modal]").forEach((d) => d.removeAttribute("data-pomeranian-modal"));
      window.__pomeranianTabFrom?.focus?.({ preventScroll: true });
    });
  }
  if (trapped.length) result.fail["focus is outside the open modal"] = trapped;
  if (options.sample) {
    const allowed = options.sample.filter((h) => h !== "none");
    const invented = outbound.filter((h) => !allowed.some((a) => h === a || h.endsWith(`.${a}`)));
    if (invented.length)
      result.fail["a sample build links to an address outside the page: answer in the page, or name the host in --sample"] = invented;
  }
  if (shift > 0.1) push(result.fail, "layout shift over 0.1 reaching this state", shift.toFixed(3));
  else if (shift > 0.02) push(result.warn, "layout shift over 0.02 reaching this state", shift.toFixed(3));
  else push(result.info, "layout shift reaching this state", shift.toFixed(3));
  return result;
}

// Waits while the page shows a sure sign of loading, up to --timeout, so a spinner that
// clears after a press is waited out instead of failing the state. A sign that already
// outlived one wait at this width (a live indicator that never clears) is not waited on
// again, so it costs one timeout per width, not one per state.
async function settle(page, options, lingering) {
  const started = Date.now();
  for (;;) {
    const busy = await page.evaluate(busyProbe);
    const fresh = busy.sure.filter((sign) => !lingering.has(sign));
    if (!fresh.length || Date.now() - started >= options.timeoutMs) return { busy, fresh, waited: Date.now() - started };
    await page.waitForTimeout(250);
  }
}

// Everything done at one state: the laws, whether it settled, the screenshot and the
// inventory. A state still loading after the wait fails, so it is retaken rather than
// judged from a picture the customer would never see settled.
async function recordState(page, options, run, { width, phone, state, loading = false, settled = null }) {
  const lingering = (run.lingering[width] ||= new Set());
  const { busy, fresh, waited } = loading
    ? { busy: await page.evaluate(busyProbe), fresh: [], waited: 0 }
    : (settled ?? (await settle(page, options, lingering)));
  const result = await measureState(page, options, phone);
  if (loading) {
    const signs = busy.sure.length + busy.likely.length;
    push(result.info, "a loading state, as declared", signs ? `${signs} loading sign(s) on screen` : "no loading sign on screen");
  } else {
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
  if (options.shots) {
    const slug =
      state
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase() || "state";
    let file = path.join(options.shots, `${width}-${slug}.png`);
    for (let n = 2; run.shotFiles.has(file); n++) file = path.join(options.shots, `${width}-${slug}-${n}.png`);
    run.shotFiles.add(file);
    try {
      await page.screenshot({ path: file, fullPage: true });
      run.shots.push({ width, state, file, midLoad: Boolean(fresh.length && !loading) });
      push(result.info, "screenshot", file);
    } catch (error) {
      push(result.fail, "the picture of this state could not be saved", String(error.message).split("\n")[0]);
    }
  }
  if (run.inventory) (run.inventory[width] ||= Object.create(null))[state] = await page.evaluate(inventoryProbe);
  return result;
}

// The current inventory against an earlier one, state by state, on the same data. A
// number that went missing fails: figures are folded, never deleted. A figure whose
// number stayed but whose unit changed or moved to its own line is a warning. A test
// hook missing from every state of a width fails: the project's tests would break (a
// hook that only moved to another state did not). A short label that went missing is a
// warning: reworded on purpose is the builder's call, a status word or a unit dropped
// is the owner's. Times and dates are warned apart, since a clock moves between runs.
// A width that was not ready this time is not compared.
function compareInventories(report, before, after) {
  const prior = before.widths || {};
  const first = report.widths[0]?.states["as loaded"];
  if (!first) return;
  if (!Object.values(prior).some((states) => Object.keys(states || {}).length)) {
    push(first.fail, "the earlier inventory is empty, so nothing was compared", "record it again on a page that was ready");
    return;
  }
  let matched = 0;
  let compared = 0;
  for (const { width, states, ready } of report.widths) {
    if (!ready) continue;
    compared++;
    for (const [state, result] of Object.entries(states)) {
      const was = prior[width]?.[state];
      const now = after?.[width]?.[state];
      if (!was || !now) continue;
      matched++;
      const values = missingFrom(was.values ?? was.figures, now.values ?? now.figures);
      // Each missing number is shown as it read before, with its unit.
      const pool = [...(was.figures || [])];
      const shown = values.map((value) => {
        const at = pool.findIndex((text) => valueOf(text) === value);
        return at === -1 ? value : pool.splice(at, 1)[0];
      });
      if (values.length) result.fail["figures missing since the earlier inventory"] = shown;
      const gone = new Set(values);
      const units = missingFrom(was.figures, now.figures).filter((text) => !gone.has(valueOf(text)));
      if (units.length) result.warn["figures whose unit changed or moved to its own line: check each still reads with its unit"] = units;
      const clocks = missingFrom(was.clocks, now.clocks);
      if (clocks.length)
        result.warn["times or dates missing since the earlier inventory: a clock that ticks between runs shows here"] = clocks;
      const words = [...new Set(missingFrom(was.words, now.words))].filter((word) => !keptInside(word, now.words));
      if (words.length)
        result.warn[
          "labels missing since the earlier inventory: reworded on purpose is your call (list it as decided); a status word or a unit dropped is the owner's"
        ] = words;
      const names = [...new Set(missingFrom(was.names, now.names))];
      if (names.length) result.warn["controls whose names changed or went missing since the earlier inventory"] = names;
      if (!values.length && !units.length && !clocks.length && !words.length && !names.length)
        push(result.info, "against the earlier inventory", "nothing went missing");
    }
    const hooksBefore = new Set(Object.values(prior[width] || {}).flatMap((state) => state.hooks || []));
    const hooksNow = new Set(Object.values(after?.[width] || {}).flatMap((state) => state.hooks || []));
    const hooks = [...hooksBefore].filter((hook) => !hooksNow.has(hook));
    if (hooks.length) states["as loaded"].fail["test hooks missing since the earlier inventory"] = hooks;
    const unmatched = Object.keys(prior[width] || {}).filter((state) => !Object.hasOwn(states, state));
    if (unmatched.length) states["as loaded"].warn["states in the earlier inventory that were not measured now"] = unmatched;
  }
  if (compared && !matched)
    push(first.fail, "no state matched the earlier inventory, so nothing was compared", "use the same widths and the same steps");
  const widthsNow = new Set(report.widths.map(({ width }) => String(width)));
  const widthsGone = Object.keys(prior).filter((width) => !widthsNow.has(width));
  if (widthsGone.length) first.warn["widths in the earlier inventory that were not measured now"] = widthsGone;
}

// Fields that refuse a paste: a paste is cancelled and nothing was put in instead (a code
// field that spreads a pasted code over its boxes cancels the paste and fills them). The
// paste mixes letters and digits, so a field that keeps only one kind still shows a
// change, and it is read again a moment later for a field that fills itself afterwards.
// It types into the page, so it runs only on a page about to be closed. Runs inside the page.
async function pasteBlocked() {
  const fields = document.querySelectorAll(
    "input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]),textarea,[contenteditable=''],[contenteditable=true]",
  );
  const content = (el) => el.value ?? el.textContent;
  const cancelled = [];
  for (const el of fields) {
    if (el.disabled || el.readOnly || !el.getClientRects().length) continue;
    const data = new DataTransfer();
    data.setData("text/plain", "a1b2");
    const before = content(el);
    const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data });
    el.dispatchEvent(paste);
    if (paste.defaultPrevented) cancelled.push([el, before]);
  }
  await new Promise((resolve) => setTimeout(resolve, 100));
  return cancelled
    .filter(([el, before]) => content(el) === before)
    .map(([el]) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : el.name ? `[name=${el.name}]` : ""}`);
}

// After a submit with an error: the first field marked invalid in the form that was sent,
// and where focus is. The form is the one `scope` names, else the one holding the focused
// or the last pressed element, else the page. Read from aria-invalid and :invalid, without
// firing the invalid event. Runs inside the page.
function firstErrorFocus(scope) {
  const name = (el) => (el ? `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}` : "nothing");
  const active = document.activeElement;
  const within = scope
    ? document.querySelector(scope)
    : active?.closest("form") || window.__pomeranianLastPressed?.()?.closest?.("form") || document;
  if (!within) return { ok: false, detail: `${scope} is not on the page` };
  const invalid = [...within.querySelectorAll("input,select,textarea,[aria-invalid=true]")].filter(
    (el) => (el.getAttribute("aria-invalid") === "true" || el.matches(":invalid")) && el.getClientRects().length,
  );
  if (!invalid.length) return { ok: false, detail: "no field is marked invalid (aria-invalid or :invalid)" };
  const ok = active === invalid[0] || invalid[0].contains(active);
  return { ok, detail: ok ? "" : `focus is on ${name(active)}, the first invalid field is ${name(invalid[0])}` };
}

// A build's steps only grow: a fix round may add checks and assertions, never drop them, or
// the regression they caught comes back unseen. The names each width walked are kept in
// .pomeranian/steps-history.json in the folder measure.mjs is run from (the project),
// under the steps file's path; a name walked before and missing now is warned. To retire
// a step on purpose, delete its name from that file. A file that cannot be read is
// warned and started afresh.
function keepStepsCumulative(report, file, walked) {
  const historyFile = path.join(process.cwd(), ".pomeranian", "steps-history.json");
  const first = report.widths[0].states["as loaded"];
  let history = {};
  if (existsSync(historyFile)) {
    try {
      history = JSON.parse(readFileSync(historyFile, "utf8"));
      if (!history || typeof history !== "object" || Array.isArray(history)) throw new Error("not an object");
    } catch (error) {
      history = {};
      push(
        first.warn,
        "the steps history could not be read, so it was started afresh",
        `${historyFile}: ${String(error.message).split("\n")[0]}`,
      );
    }
  }
  const inside = path.relative(process.cwd(), file);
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

// Buttons that change the page in place: without steps, what they open is never measured.
function untriedControls() {
  const shown = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
  return [...document.querySelectorAll("button, [role=button], summary, [aria-expanded], input[type=submit]")].filter(shown).length;
}

// Waits for the page to be ready before anything is measured. With --ready, the page must
// show that element in time, or it fails and nothing is measured: a half-loaded page that
// passes is worse than no measurement. Without it, the old settle: network idle (capped,
// since many pages poll) then --wait.
async function waitUntilReady(page, options, loaded) {
  if (options.ready) {
    try {
      await page.locator(options.ready).first().waitFor({ state: "visible", timeout: options.timeoutMs });
    } catch {
      push(
        loaded.fail,
        "the page was not ready, so nothing at this width was measured",
        `${options.ready} did not appear within ${options.timeoutMs / 1000} s (see the errors and requests below before waiting longer)`,
      );
      return false;
    }
  } else {
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  }
  await page.waitForTimeout(options.settle);
  return true;
}

async function measureWidth(browser, width, options, steps, run) {
  const phone = width < 600;
  const viewport = { width, height: phone ? 844 : 800 };
  const states = Object.create(null); // a state may be called anything, "constructor" included
  // Steps wait on conditions in the page, which a strict script policy would refuse.
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    hasTouch: phone,
    isMobile: phone,
    bypassCSP: Boolean(steps),
    colorScheme: options.dark ? "dark" : "light",
  });
  // A recorded answer replayed, so a scenario that takes minutes is waited on once, when
  // it was recorded. Requests the recording does not hold go to the network.
  if (options.har) await context.routeFromHAR(options.har, { notFound: "fallback" });
  await context.addInitScript(watchLayoutShift);
  // Presses are counted here, outside the page, so a walk across several pages keeps
  // its count. A press is a pointer going down or Enter or Space, so a label that
  // forwards its click to its input counts once.
  const pressed = { count: 0 };
  await context.exposeBinding("__pomeranianPress", () => {
    pressed.count++;
  });
  // The control each press landed on is kept until the next press or check: if the press
  // removed, hid or disabled it and focus fell to the page, a keyboard user starts over.
  await context.addInitScript(() => {
    let last = null;
    let lastPressed = null;
    const lost = [];
    const gone = (el) => !el.isConnected || el.disabled || el.getAttribute("aria-disabled") === "true" || !el.getClientRects().length;
    const settleFocus = () => {
      const active = document.activeElement;
      if (last && gone(last) && (!active || active === document.body)) {
        const text = (last.getAttribute("aria-label") || last.textContent || "").replace(/\s+/g, " ").trim().slice(0, 32);
        lost.push(`${last.tagName.toLowerCase()}${last.id ? `#${last.id}` : ""}${text ? ` "${text}"` : ""}`);
      }
      last = null;
    };
    window.__pomeranianLastPressed = () => lastPressed;
    window.__pomeranianFocusLost = () => {
      settleFocus();
      return lost.splice(0);
    };
    const press = (event) => {
      settleFocus();
      last =
        event.target?.closest?.(
          "a[href],button,input,select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=switch],[role=checkbox],[role=radio],[role=option]",
        ) ?? null;
      lastPressed = last ?? lastPressed;
      window.__pomeranianPress?.();
    };
    addEventListener("pointerdown", (event) => event.isTrusted && event.isPrimary && press(event), true);
    addEventListener(
      "keydown",
      (event) => event.isTrusted && !event.repeat && (event.key === "Enter" || event.key === " ") && press(event),
      true,
    );
  });
  const page = await context.newPage();

  const favicon = (address) => /\/favicon\.ico(\?|$)/.test(address || "");
  const consoleErrors = new Set();
  const failedRequests = new Set();
  page.on("console", (message) => {
    if (message.type() === "error" && !favicon(message.location()?.url)) consoleErrors.add(message.text().slice(0, 140));
  });
  page.on("pageerror", (error) => consoleErrors.add(String(error.message).slice(0, 140)));
  page.on("requestfailed", (request) => {
    if (!favicon(request.url())) failedRequests.add(`${request.url().slice(0, 100)} (${request.failure()?.errorText || "failed"})`);
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && !favicon(response.url())) failedRequests.add(`${response.url().slice(0, 100)} (${response.status()})`);
  });

  const loaded = { fail: {}, warn: {}, info: {} };
  states["as loaded"] = loaded;
  let ready = false;
  try {
    await page.goto(options.url, { waitUntil: "load", timeout: options.timeoutMs });
    ready = await waitUntilReady(page, options, loaded);
  } catch (error) {
    push(loaded.fail, "page did not load", String(error.message).split("\n")[0]);
  }
  // A page that never got ready is not measured, but its console errors and failed
  // requests are still reported below: they usually say why.
  if (!ready) run.unready = true;
  if (ready) {
    try {
      Object.assign(loaded, await recordState(page, options, run, { width, phone, state: "as loaded" }));

      if (!phone) {
        const missing = await invisibleFocus(page);
        if (missing.length) loaded.fail["keyboard focus is not visible"] = missing;
      }
      if (options.press) {
        const ms = await page.evaluate(pressToChange, options.press);
        const key = `press "${options.press}" to first change`;
        if (ms === -1) push(loaded.fail, key, "selector not found");
        else if (!Number.isFinite(ms)) push(loaded.fail, key, "nothing changed within 3 s");
        else if (ms > DOHERTY_MS) push(loaded.fail, key, `${Math.round(ms)} ms (Doherty: ${DOHERTY_MS} ms)`);
        else push(loaded.info, key, `${Math.round(ms)} ms`);
      }
      loaded.untried = await page.evaluate(untriedControls);
      let latest = "as loaded";
      if (steps) {
        const walked = (run.walked[width] = { checks: new Set(), assertions: new Set() });
        // The walk: presses and seconds from the start of the steps to each state, not
        // counting the time spent measuring. A budget fails the state when it is over.
        const started = Date.now();
        let measuring = 0;
        const before = pressed.count;
        await page.evaluate(() => window.__pomeranianFocusLost?.());
        const check = async (name, { presses: pressBudget, seconds: secondsBudget, loading = false } = {}) => {
          walked.checks.add(String(name));
          // The customer waits for loading too, so the wait counts in the walk's seconds.
          const settled = loading ? null : await settle(page, options, (run.lingering[width] ||= new Set()));
          const lost = (await page.evaluate(() => window.__pomeranianFocusLost?.())) ?? [];
          const presses = pressed.count - before;
          const seconds = (Date.now() - started - measuring) / 1000;
          const from = Date.now();
          await page.waitForTimeout(250);
          let key = String(name);
          for (let n = 2; Object.hasOwn(states, key); n++) key = `${name} (${n})`; // a name used twice keeps both
          const result = await recordState(page, options, run, { width, phone, state: key, loading, settled });
          const walk = `${presses} press${presses === 1 ? "" : "es"}, ${seconds.toFixed(1)} s`;
          if (pressBudget !== undefined && presses > pressBudget)
            push(result.fail, "the walk to this state is over budget", `${walk}; budget ${pressBudget} presses`);
          else if (secondsBudget !== undefined && seconds > secondsBudget)
            push(result.fail, "the walk to this state is over budget", `${walk}; budget ${secondsBudget} s`);
          else push(result.info, "the walk to this state", walk);
          if (lost.length) result.fail["focus fell to the page after a press removed or disabled its control"] = lost;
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
          const { ok, detail } = await page.evaluate(firstErrorFocus, scope);
          assert("focus is on the first invalid field after the submit", ok, detail);
        };
        try {
          await steps({ page, check, assert, firstErrorFocused, width, phone });
          if (Object.keys(states).length === 1) push(loaded.fail, "the steps file measured no state", "it never called check()");
        } catch (error) {
          push(loaded.fail, "the steps file stopped", String(error.message).split("\n")[0]);
        }
      }
      // Run last, on the state the walk ended in, and reported there.
      const blocked = await page.evaluate(pasteBlocked);
      if (blocked.length) states[latest].fail["a field refuses paste (a password manager or a pasted code cannot fill it)"] = blocked;
    } catch (error) {
      push(loaded.fail, "the measurement stopped", String(error.message).split("\n")[0]);
    }
  }
  await context.close();

  // A second load with reduced motion on, and with the page's own script policy in force
  // whatever the steps needed: nothing moves, nothing loops, and what the policy blocks
  // is reported. Sampled once after load. A slow page (--ready) gets it at the first
  // width only, so its scenario is not waited on twice per width.
  // On a slow page it runs at the first width that got ready, so it always runs once.
  if (ready && (!options.ready || !run.reducedDone)) {
    run.reducedDone = true;
    const reducedContext = await browser.newContext({ viewport, reducedMotion: "reduce", colorScheme: options.dark ? "dark" : "light" });
    if (options.har) await reducedContext.routeFromHAR(options.har, { notFound: "fallback" });
    const reducedPage = await reducedContext.newPage();
    reducedPage.on("console", (message) => {
      if (message.type() === "error" && !favicon(message.location()?.url)) consoleErrors.add(message.text().slice(0, 140));
    });
    try {
      await reducedPage.goto(options.url, { waitUntil: "load", timeout: options.timeoutMs });
      if (options.ready) await reducedPage.locator(options.ready).first().waitFor({ state: "visible", timeout: options.timeoutMs });
      await reducedPage.waitForTimeout(Math.max(options.settle, 600));
      const moving = await reducedPage.evaluate(motionProbe);
      if (moving.length) loaded.fail["still moving under reduced motion"] = moving;
    } catch (error) {
      push(loaded.fail, "page did not load with reduced motion on", String(error.message).split("\n")[0]);
    }
    await reducedContext.close();
  }
  const drawing = [...consoleErrors].filter((text) => /webgl|gpu|context lost/i.test(text));
  if (drawing.length) loaded.fail["the page could not draw, so what it draws was not measured"] = drawing;
  if (consoleErrors.size) loaded.fail["console errors"] = [...consoleErrors];
  if (failedRequests.size) loaded.fail["failed requests"] = [...failedRequests];
  return { states, ready };
}

function print(report, maxShown) {
  console.log(`pomeranian measure: ${report.url}`);
  for (const { width, states } of report.widths) {
    for (const [state, result] of Object.entries(states)) {
      console.log(`\n== ${width} px${state === "as loaded" ? "" : ` · ${state}`} ==`);
      for (const level of ["fail", "warn", "info"]) {
        for (const [key, items] of Object.entries(result[level])) {
          const head = `${level.toUpperCase().padEnd(4)} ${key}`;
          if (level === "info") {
            console.log(`${head}: ${items.join(", ")}`);
            continue;
          }
          console.log(`${head} (${items.length})`);
          for (const item of items.slice(0, maxShown)) console.log(`       - ${item}`);
          if (items.length > maxShown) console.log(`       ... ${items.length - maxShown} more (--max to see them)`);
        }
      }
      if (!Object.keys(result.fail).length) console.log("PASS no measurable law broken here");
    }
  }
  const untried = Math.max(0, ...report.widths.map(({ states }) => states["as loaded"].untried || 0));
  if (!report.stepped && untried) {
    console.log(`\nOnly the page as loaded was measured. ${untried} button(s) open states that were not: add --steps to walk them.`);
  }
  const unseen = report.stepped ? "wrong destinations, copy" : "states behind a press, wrong destinations, copy";
  console.log(
    `\n${report.fail} failing check(s), ${report.warn} warning(s). Not measured here: ${unseen}, the outcome vocabulary, taste. See references/verify.md.`,
  );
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
    throw new Error(`--har: ${file} is not a HAR recording (${String(error.message).split("\n")[0]})`, { cause: error });
  }
  if (!Array.isArray(entries)) throw new Error(`--har: ${file} is not a HAR recording (no log.entries)`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help || !options.url) {
    (options.help ? console.log : console.error)(
      'usage: node measure.mjs <url> [--widths 1280,390] [--steps <file.mjs>] [--scale 13,15,20] [--decision] [--press "<selector>"] [--dark] [--page] [--sample <hosts|none>] [--wait <ms>] [--max <n>] [--json]\n' +
        '                        [--ready "<selector>"] [--timeout <s>] [--shots <dir>] [--inventory <file.json>] [--compare <before.json>] [--har <file.har>]\n' +
        "See references/verify.md for what it checks and how to write a steps file.",
    );
    return options.help ? 0 : 2;
  }
  let steps = null;
  if (options.steps) {
    steps = (await import(pathToFileURL(path.resolve(options.steps)).href)).default;
    if (typeof steps !== "function") throw new Error(`${options.steps} must export a default async function`);
  }
  // Read the earlier inventory first, so a wrong path stops the run before the browser does.
  const before = options.compare ? JSON.parse(readFileSync(options.compare, "utf8")) : null;
  if (options.har) checkRecording(options.har);
  if (options.shots) {
    try {
      mkdirSync(options.shots, { recursive: true });
      accessSync(options.shots, constants.W_OK);
    } catch (error) {
      throw new Error(`--shots: ${options.shots} cannot be written to (${error.code || error.message})`, { cause: error });
    }
  }
  const run = {
    shots: [],
    shotFiles: new Set(),
    inventory: options.inventory || options.compare ? Object.create(null) : null,
    lingering: {},
    unready: false,
    reducedDone: false,
    walked: {},
  };
  const { chromium } = loadPlaywright();
  const browser = await launch(chromium);
  const report = { url: options.url, stepped: Boolean(steps), widths: [], fail: 0, warn: 0 };
  try {
    for (const width of options.widths) {
      const { states, ready } = await measureWidth(browser, width, options, steps, run);
      report.widths.push({ width, states, ready });
    }
  } finally {
    await browser.close();
  }
  if (before) compareInventories(report, before, run.inventory);
  if (steps && !run.unready) keepStepsCumulative(report, path.resolve(options.steps), run.walked);
  for (const { states } of report.widths) {
    for (const result of Object.values(states)) {
      report.fail += Object.keys(result.fail).length;
      report.warn += Object.keys(result.warn).length;
    }
  }
  if (options.shots) writeFileSync(path.join(options.shots, "shots.json"), JSON.stringify({ url: options.url, shots: run.shots }, null, 2));
  // An inventory from a page that was not ready would be an empty baseline that every
  // later compare passes against, so it is not written, and an earlier one is kept.
  if (options.inventory && !run.unready)
    writeFileSync(options.inventory, JSON.stringify({ url: options.url, widths: run.inventory }, null, 2));
  else if (options.inventory)
    console.error(`--inventory: not written, since the page was not ready at every width; ${options.inventory} is unchanged`);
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
