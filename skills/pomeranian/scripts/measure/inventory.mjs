// The inventory: what each state says (figures, short labels, test hooks, control names),
// written with --inventory and compared with an earlier one with --compare, so a redesign
// proves it lost nothing.

import { inPage } from "./probes/helpers.mjs";
import { push } from "./report.mjs";

// What a state says, for comparing before and after a redesign: its lines of text (where
// figures and status words live), every test hook and every control's name. Read without
// touching the page: text is gathered from the text nodes a person can see, a line per
// block, so a unit restyled inline still reads "4.2 kg" and text hidden for screen readers
// only is left out. Whole page, not only the first screen. Runs inside the page.
function inventoryText(h) {
  const CONTROLS = 'a[href], button, input:not([type=hidden]), select, textarea, [role="button"], [role="tab"]';
  const skipTags = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "TEXTAREA"]);
  const unseen = new Map();
  // Hidden for everyone, or only for screen readers (the usual 1 px clipped box).
  const hidden = (el) => {
    if (!el || el === document.body) return false;
    if (unseen.has(el)) return unseen.get(el);
    let result = skipTags.has(el.tagName) || !h.shown(el);
    if (!result) {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const clip = cs.clipPath === "inset(50%)" || cs.clip === "rect(0px, 0px, 0px, 0px)";
      result = (r.width <= 1 && r.height <= 1 && cs.overflow === "hidden") || clip || hidden(el.parentElement);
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
  const blocks = [];
  let block = null;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || hidden(parent)) continue;
    const here = blockOf(parent);
    // Space between two inline pieces keeps their words apart ("Replay Reset", not "ReplayReset").
    const blank = !node.textContent.trim();
    if (here === block && lines.length) lines[lines.length - 1] += blank ? " " : node.textContent;
    else if (blank) continue;
    else {
      lines.push(node.textContent);
      blocks.push(here);
    }
    block = here;
  }
  // The label a line of figures sits beside, read from the page's structure: its row's
  // heading and its column's in a table, its term in a definition list, else the short text
  // just before it in the same group. A line that carries its own words needs none.
  const text = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
  const short = (t) => (t && t.length <= 40 && /\p{L}/u.test(t.replace(/[\p{Nd},.:%-]+/gu, "")) ? t : "");
  const labelOf = (el) => {
    const cell = el.closest("td, th");
    if (cell) {
      const row = [...(cell.parentElement?.children || [])].filter((c) => c !== cell);
      const column = cell.closest("table")?.tHead?.rows[0]?.children[cell.cellIndex];
      return [short(text(row.find((c) => c.tagName === "TH") || row[0])), short(text(column))].filter(Boolean).join(" / ");
    }
    const dd = el.closest("dd");
    if (dd) {
      let dt = dd.previousElementSibling;
      while (dt && dt.tagName !== "DT") dt = dt.previousElementSibling;
      return short(text(dt));
    }
    const named = el.closest("[aria-label]");
    if (named && named !== document.body && short(named.getAttribute("aria-label"))) return named.getAttribute("aria-label").trim();
    // Up through wrappers only: an element first among siblings (a list's first item, a
    // card that leads with its value) has no label before it, never the heading above.
    // A label holds no figure: text with one is another item, not its label.
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      const before = node.previousElementSibling;
      if (before) return hidden(before) || /\p{Nd}/u.test(text(before)) ? "" : short(text(before));
      if ((node.parentElement?.children.length ?? 1) > 1) return "";
    }
    return "";
  };
  const labels = blocks.map((el) => (/\p{Nd}/u.test(text(el)) ? labelOf(el) : ""));
  const hooks = [...document.querySelectorAll("[data-testid], [data-test-id], [data-test], [data-cy]")].map(
    (el) => el.getAttribute("data-testid") ?? el.getAttribute("data-test-id") ?? el.getAttribute("data-test") ?? el.getAttribute("data-cy"),
  );
  const usable = (el) => !el.disabled && el.getAttribute("aria-disabled") !== "true";
  const nameOf = (el) =>
    (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim();
  // Each control by name: shown or hidden, and of the shown, the ones disabled.
  const said = { names: [], off: [], unseen: [] };
  for (const el of document.querySelectorAll(CONTROLS)) {
    const name = nameOf(el);
    if (!name) continue;
    if (hidden(el)) said.unseen.push(name);
    else (said.names.push(name), usable(el) || said.off.push(name));
  }
  return { lines, labels, hooks, ...said };
}

// Dates and times are taken whole first ("2026-12-01", "6:05 PM", "18:29 UTC"), then
// numbers: a sign only at the start of a word (so "ABC-19" is 19), any script's digits,
// and a unit when a short word ends right after it ("4.2 kg"; "11,154 orders" is a count).
const CLOCK =
  /\b\d{4}-\d{2}-\d{2}(?:[T ]\d{1,2}:\d{2}(?::\d{2})?)?(?:\s?(?:UTC|GMT|Z)\b)?|\b\d{1,4}[./]\d{1,2}[./]\d{1,4}\b|\b\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AaPp]\.?[Mm]\.?)?(?:\s?(?:UTC|GMT|Z)\b)?/g;
const NUMBER = /(?:(?<![\p{L}\p{N}])[-−+])?\p{Nd}[\p{Nd},.]*(?:\s?(%|[\p{L}µ°Ω$€£¥][\p{L}µ°Ω/²³]{0,5}(?![\p{L}])))?/gu;

// The number of a figure without its unit: "4.2 kg" is 4.2.
const valueOf = (text) => text.replace(/\s?(%|[^\p{Nd},.−+-].*)$/u, "").trim();

// The way a state is read. An earlier inventory read another way is compared on its
// figures, hooks and control names only: its labels, units and control states were read
// differently, and would be reported as changes no one made.
const FORMAT = 2;

/** Every figure, time and short label of a state, with its test hooks and control names. */
export async function readInventory(page) {
  const { lines, labels = [], hooks, names, off = [], unseen = [] } = await inPage(page, inventoryText);
  const said = { format: FORMAT, figures: [], values: [], clocks: [], words: [], pairs: [], hooks, names, off, unseen };
  for (const [at, raw] of lines.entries()) {
    const line = raw.replace(/\s+/g, " ").trim();
    if (!line) continue;
    const rest = line.replace(CLOCK, (match) => {
      said.clocks.push(match.trim());
      return " ";
    });
    // Each figure with its label: the line's own words, else the one the structure gives.
    const own = rest.replace(NUMBER, " ").replace(/\s+/g, " ").trim();
    const beside = (/\p{L}/u.test(own) && own.length <= 40 ? own : labels[at] || "").toLowerCase();
    for (const [match] of rest.matchAll(NUMBER)) {
      said.figures.push(match.trim());
      said.values.push(valueOf(match));
      if (beside) said.pairs.push([beside, valueOf(match)]);
    }
    // A short label with letters may carry meaning (a status, a unit, a name). Prose is
    // left out: it is reworded on purpose. Read with its dates and times taken out, so a
    // clock that moved is not a new label.
    const label = rest.replace(/\s+/g, " ").trim();
    if (/\p{L}/u.test(label.replace(NUMBER, "")) && label.length <= 40) said.words.push(label.toLowerCase());
  }
  return said;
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

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// A label merged into a longer one ("peak" into "peak 18:29") was kept, in any script.
const keptInside = (word, after) =>
  after.some((line) => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(word)}($|[^\\p{L}\\p{N}])`, "u").test(line));

const MISSING = {
  values: "figures missing since the earlier inventory",
  units: "figures whose unit changed or moved to its own line: check each still reads with its unit",
  clocks: "times or dates missing since the earlier inventory: a clock that ticks between runs shows here",
  words:
    "labels missing since the earlier inventory: reworded on purpose is your call (list it as decided); a status word or a unit dropped is the owner's",
  names: "controls whose names changed or went missing since the earlier inventory",
  hidden:
    "controls hidden since the earlier inventory: hidden on purpose is your call (list it as decided); a step the journey needs is not",
  off: "controls usable before and disabled now: disabled on purpose (loading, nothing left to take) is your call; an action the journey needs is not",
};
const MOVED = "figures beside a different label since the earlier inventory: on the same data a figure keeps its label";

// Figures that changed label on the same data: a figure gone from a label that is still
// there, now beside another label both inventories have. Two readings exchanged show
// here; a figure added beside a label, or a label reworded, does not.
function movedPairs(was = [], now = []) {
  const byLabel = (pairs) => {
    const map = new Map();
    for (const [label, value] of pairs) map.set(label, [...(map.get(label) || []), value]);
    return map;
  };
  const before = byLabel(was);
  const after = byLabel(now);
  const moved = [];
  for (const [label, values] of before) {
    const nowValues = after.get(label);
    if (!nowValues) continue;
    const left = missingFrom(values, nowValues).filter((value) =>
      [...after].some(([other, there]) => other !== label && before.has(other) && missingFrom(there, before.get(other)).includes(value)),
    );
    if (left.length) moved.push(`${label}: was ${[...values].sort().join(", ")}, now ${[...nowValues].sort().join(", ")}`);
  }
  return moved;
}

// One state against its earlier self. A number that went missing fails: figures are
// folded, never deleted. A figure whose number stayed but whose unit changed or moved
// to its own line is a warning, as is a short label or a control's name gone missing.
function compareState(result, was, now) {
  const values = missingFrom(was.values ?? was.figures, now.values ?? now.figures);
  // Each missing number is shown as it read before, with its unit.
  const pool = [...(was.figures || [])];
  const shown = values.map((value) => {
    const at = pool.findIndex((text) => valueOf(text) === value);
    return at === -1 ? value : pool.splice(at, 1)[0];
  });
  if (values.length) result.fail[MISSING.values] = shown;
  const gone = new Set(values);
  const lost = {
    units: missingFrom(was.figures, now.figures).filter((text) => !gone.has(valueOf(text))),
    clocks: missingFrom(was.clocks, now.clocks),
    words: [...new Set(missingFrom(was.words, now.words))].filter((word) => !keptInside(word, now.words)),
    names: [...new Set(missingFrom(was.names, now.names))],
  };
  // A control still in the page but hidden is said as hidden, not as gone.
  const unseen = new Set(now.unseen || []);
  lost.hidden = lost.names.filter((name) => unseen.has(name));
  lost.names = lost.names.filter((name) => !unseen.has(name));
  const usable = new Set((now.names || []).filter((name) => !(now.off || []).includes(name)));
  lost.off = [
    ...new Set((now.off || []).filter((name) => (was.names || []).includes(name) && !(was.off || []).includes(name) && !usable.has(name))),
  ];
  const moved = was.format === FORMAT ? movedPairs(was.pairs, now.pairs) : [];
  if (moved.length) result.fail[MOVED] = moved;
  if (was.format !== FORMAT) {
    lost.units = lost.words = lost.off = [];
    push(
      result.info,
      "against the earlier inventory",
      "recorded by an earlier version: labels, units and control states not compared; record it again to compare them",
    );
  }
  for (const [kind, items] of Object.entries(lost)) if (items.length) result.warn[MISSING[kind]] = items;
  if (!values.length && !moved.length && !Object.values(lost).some((items) => items.length))
    push(result.info, "against the earlier inventory", "nothing went missing");
}

// A test hook missing from every state of a width fails: the project's tests would break
// (a hook that only moved to another state did not).
function compareWidth(states, was = {}, now = {}) {
  const hooksNow = new Set(Object.values(now).flatMap((state) => state.hooks || []));
  const hooks = [...new Set(Object.values(was).flatMap((state) => state.hooks || []))].filter((hook) => !hooksNow.has(hook));
  if (hooks.length) states["as loaded"].fail["test hooks missing since the earlier inventory"] = hooks;
  const unmatched = Object.keys(was).filter((state) => !Object.hasOwn(states, state));
  if (unmatched.length) states["as loaded"].warn["states in the earlier inventory that were not measured now"] = unmatched;
}

/**
 * The current inventory against an earlier one, state by state, on the same data.
 * Times and dates are warned apart, since a clock moves between runs. A width that was
 * not ready this time is not compared.
 */
export function compareInventories(report, before, after) {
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
      compareState(result, was, now);
    }
    compareWidth(states, prior[width], after?.[width]);
  }
  if (compared && !matched)
    push(first.fail, "no state matched the earlier inventory, so nothing was compared", "use the same widths and the same steps");
  const widthsNow = new Set(report.widths.map(({ width }) => String(width)));
  const widthsGone = Object.keys(prior).filter((width) => !widthsNow.has(width));
  if (widthsGone.length) first.warn["widths in the earlier inventory that were not measured now"] = widthsGone;
}
