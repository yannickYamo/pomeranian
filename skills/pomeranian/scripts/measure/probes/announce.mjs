// A press that changes the screen in silence: new words appeared, yet no live region said
// anything, nothing spoken arrived, focus did not move to the new content and the pressed
// control's own state stayed the same, so a screen reader user is told nothing.
// Installed as an init script; `h` is the page helpers.
//
// An element that was already on the page and is given its alert role or aria-live in the
// same moment as its words is not counted as spoken: a screen reader often ignores a live
// role that was not there before the words changed.
//
// It judges a button (and Enter in a field, as a press on its form's submit button), from
// the press until the next press, key or typed character. It does not see: live regions
// inside a shadow root, text that was already in the page and is shown by opacity or
// height, or a page whose own text changes all the time for another reason.

const SETTINGS = {
  // A region whose changes are spoken, if it was on the page before its words changed.
  LIVE: "[aria-live]:not([aria-live=off]),[role=status],[role=alert],[role=log],output",
  // Spoken as it arrives or is shown: an alert, or a dialog that opens.
  ARRIVES: "[role=alert],[role=alertdialog],[role=dialog],dialog",
  // Only a plain button is judged: a link leaves the page, and a tab, switch, checkbox or
  // menu item says its own change.
  BUTTON: "button,[role=button],input[type=submit],input[type=button]",
  SUBMIT: "button:not([type=button]):not([type=reset]),input[type=submit]",
  FIELD: "input,textarea,select,[contenteditable='']",
  OWN_STATE: ["aria-expanded", "aria-pressed", "aria-checked", "aria-selected", "aria-current"],
  ENOUGH: 16, // characters of new text: under this it is a label or a digit, not a change of screen
};

/** How a press is read: what was on the page when it began, and whether it ended in silence. */
export function announceJudge(h, c) {
  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  const state = (el) =>
    c.OWN_STATE.map((name) => el.getAttribute(name)).join("|") + `|${el.closest("[aria-sort]")?.getAttribute("aria-sort") ?? ""}`;
  // What a person can read, a line at a time.
  // An SVG element has no innerText: it has no lines.
  const linesOf = (el) => ((el && h.visible(el, false) && el.innerText) || "").split("\n").map(clean).filter(Boolean);
  const label = (el) => clean(el.innerText || el.value);
  // A line without the pressed control's label and with its digits levelled, so "Copy"
  // turning into "Copied" beside a sentence, or a count going up, is not a new line.
  const level = (line, own) => clean(own ? line.replace(own, "") : line).replace(/\d+/g, "0");
  const shownNow = (selector) => [...document.querySelectorAll(selector)].filter((el) => h.shown(el, false));
  const begin = (el) => ({
    el,
    state: state(el),
    old: linesOf(document.body).map((line) => level(line, label(el))),
    live: new Map([...document.querySelectorAll(c.LIVE)].map((region) => [region, clean(region.textContent)])),
    arrived: new Set(shownNow(c.ARRIVES)),
    fields: new WeakSet(shownNow(c.FIELD)),
    appeared: new Set(),
    dressed: new WeakSet(),
    said: false,
    moved: false,
    reported: false,
  });
  const spoken = (p) =>
    p.said ||
    [...p.live].some(([region, was]) => region.isConnected && clean(region.textContent) && clean(region.textContent) !== was) ||
    shownNow(c.ARRIVES).some((el) => !p.arrived.has(el) && !p.dressed.has(el) && clean(el.textContent));
  // New lines: on the page now, or shown and already gone (a message that left by itself).
  // A line whose words were all in one old line is that line with something removed.
  const added = (p) => {
    const own = label(p.el);
    const old = p.old.map((text) => ({ text, words: new Set(text.split(" ")) }));
    const known = (line) => old.some((was) => was.text === line || line.split(" ").every((word) => was.words.has(word)));
    const page = clean(document.body.innerText);
    const gone = [...p.appeared].filter((line) => !page.includes(line));
    return [...new Set([...linesOf(document.body), ...gone])].filter((line) => level(line, own) && !known(level(line, own)));
  };
  const judge = (p) => {
    if (p.reported || p.moved || !p.el.isConnected || state(p.el) !== p.state || spoken(p)) return null;
    const text = added(p).join(" ");
    if (text.length < c.ENOUGH) return null;
    p.reported = true;
    return `${h.name(p.el, 32, true)}, then "${text.slice(0, 40)}"`;
  };
  return { begin, judge, clean, linesOf };
}

/** Follows each press in the page; `j` is `announceJudge`'s reading of it. */
export function announceTracker(h, c, j) {
  const { begin, clean, linesOf } = j;
  let pending = null;
  const silent = [];
  const note = (p) => {
    const finding = p && j.judge(p);
    if (finding) silent.push(finding);
  };
  const close = () => {
    note(pending);
    pending = null;
  };
  // A settled check ends the press; a loading check keeps it, so a result that lands
  // after the loading state is still judged.
  window.__pomeranianSilent = (keep = false) => {
    note(pending);
    if (!keep) pending = null;
    return silent.splice(0);
  };
  const press = (event) => {
    close();
    const at = event.target;
    const typed = event.type === "keydown" && event.key === "Enter" && at?.matches?.("input");
    const el = typed ? at.form?.querySelector(c.SUBMIT) : at?.closest?.(c.BUTTON);
    if (el) pending = begin(el);
  };
  addEventListener("pointerdown", (event) => event.isTrusted && event.isPrimary && press(event), true);
  const key = (event) => event.isTrusted && !event.repeat && (event.key === "Enter" || event.key === " " ? press(event) : close());
  addEventListener("keydown", key, true);
  addEventListener("input", close, true);
  // Focus that goes to new content says it. Focus put into a field that was already there
  // is the person (or the walk) moving on.
  const focused = ({ target }) => {
    if (!pending || pending.el.contains(target)) return;
    if (!(target.matches?.(c.FIELD) && pending.fields.has(target))) pending.moved = true;
  };
  addEventListener("focusin", focused, true);
  const seen = (record) => {
    const at = record.target.nodeType === 1 ? record.target : record.target.parentElement;
    // A role or aria-live put on an element that was already there: it arrives too late to speak these words.
    if (record.type === "attributes") return void pending.dressed.add(at);
    if (!at || pending.el.contains(at)) return;
    const region = at.closest(c.LIVE);
    const now = region && clean(region.textContent);
    if (region && pending.live.has(region) && now && now !== pending.live.get(region)) pending.said = true;
    if (pending.appeared.size > 200) return;
    if (record.type === "characterData") pending.appeared.add(clean(record.target.data));
    for (const node of record.addedNodes) {
      if (node.nodeType === 1) linesOf(node).forEach((line) => pending.appeared.add(line));
      else if (node.nodeType === 3 && h.visible(at, false)) pending.appeared.add(clean(node.data));
    }
  };
  new MutationObserver((records) => records.forEach((record) => pending && seen(record))).observe(document, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ["role", "aria-live"],
  });
}

/** The init script that installs the tracker, with the page helpers. */
export const announceScript = (pageHelpers) =>
  `((h, c) => (${announceTracker})(h, c, (${announceJudge})(h, c)))((${pageHelpers})(), ${JSON.stringify(SETTINGS)});`;
