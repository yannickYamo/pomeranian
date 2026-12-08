// The in-page helper set every probe shares: whether an element is visible, its name in a
// report line, and boxes. `pageHelpers` runs inside the page, so it refers to nothing
// outside itself; `inPage` hands it to a probe as its first argument.

/**
 * Builds the helper set inside the page.
 * @returns {object} helpers, passed to probes as `h`
 */
export function pageHelpers() {
  // Shown by CSS: not display none, not visibility hidden, and (unless asked not to) not
  // fully transparent.
  const shown = (el, opacity = true) => !el.checkVisibility || el.checkVisibility({ checkOpacity: opacity, checkVisibilityCSS: true });
  const sized = (r) => r.width > 0 && r.height > 0;
  const visible = (el, opacity = true) => el.isConnected && shown(el, opacity) && sized(el.getBoundingClientRect());
  const onScreen = (r) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  // A box from its edges, with its size.
  const box = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top });
  // Behind an open modal dialog: the page under it is inert, so no one reads or presses it.
  // Text another element lies over (a popover, a sticky bar) is not read where it is: the
  // element on top is judged instead.
  const covered = (el) => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
    const top = document.elementFromPoint(x, y);
    if (!top || el.contains(top) || top.contains(el)) return false;
    // Only a solid cover hides it: a clear layer (a card's stretched link) leaves it in view.
    const fill = (getComputedStyle(top).backgroundColor.match(/[\d.]+/g) ?? []).map(Number);
    return fill.length >= 3 && (fill.length < 4 || fill[3] >= 0.9);
  };
  const behindModal = (el) => {
    const open = [...document.querySelectorAll('dialog[open],[aria-modal="true"]')].filter(
      (d) => visible(d) && (d.tagName !== "DIALOG" || d.matches(":modal") || d.getAttribute("aria-modal") === "true"),
    );
    return open.length > 0 && !open.some((d) => d.contains(el));
  };

  // What a person reads on an element, collapsed to one short line.
  const text = (el, max = 32) => (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, max);
  // A control's name as a screen reader would start to compute it: aria-labelledby, then
  // aria-label, its label, its text, placeholder, title and value.
  const accessibleText = (el) => {
    const by = el.getAttribute("aria-labelledby");
    const labelled = by && by.split(/\s+/).map((id) => document.getElementById(id)?.textContent || "");
    const own = [el.getAttribute("aria-label"), el.labels?.[0]?.textContent, el.textContent, el.getAttribute("placeholder")];
    const named = labelled ? labelled.join(" ") : [...own, el.getAttribute("title"), el.value].find(Boolean);
    return (named || "").replace(/\s+/g, " ").trim();
  };
  // The tag with its id, or with its first `classes` class names when it has no id.
  const tag = (el, classes = 0) => {
    let out = el.tagName.toLowerCase();
    if (el.id) out += `#${el.id}`;
    else if (classes && typeof el.className === "string" && el.className.trim()) {
      out += `.${el.className.trim().split(/\s+/).slice(0, classes).join(".")}`;
    }
    return out;
  };
  // `button#send "Send"`: the tag, then the text when there is any (or always, quoted).
  const name = (el, max = 32, always = false) => {
    if (!el) return "nothing";
    const words = text(el, max);
    return words || always ? `${tag(el)} "${words}"` : tag(el);
  };
  // The fuller name a law's finding carries: two class names, then the text.
  const label = (el) => {
    if (!el?.tagName) return "?";
    const words = text(el);
    return words ? `${tag(el, 2)} "${words}"` : tag(el, 2);
  };

  // A pointer target is a control or carries a control's role. A bare tabindex makes a
  // thing focusable (a scrolling pane, a term with a tip), which is not a press target.
  const CONTROL =
    "a[href],button,input,select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=switch],[role=checkbox],[role=radio]";
  const TARGETS = `${CONTROL.replace("input,", "input:not([type=hidden]),")},[tabindex]:not([tabindex="-1"])`;
  const FOCUSABLE = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])';

  return {
    shown,
    sized,
    visible,
    onScreen,
    box,
    behindModal,
    covered,
    text,
    accessibleText,
    tag,
    name,
    label,
    CONTROL,
    TARGETS,
    FOCUSABLE,
  };
}

/**
 * Runs `probe(h, arg)` inside the page with the helper set as `h`.
 * @param {import("playwright-core").Page} page
 * @param {Function} probe self-contained apart from `h`
 * @param {unknown} [arg] anything JSON can carry
 */
// The page under an --agent-walk wrapper, so a fragment can read it.
export const REAL_PAGE = Symbol.for("pomeranian.page");

/** The page itself, under an --agent-walk wrapper or not. */
export const unwrapped = (page) => page?.[REAL_PAGE] ?? page;

export function inPage(page, probe, arg) {
  return (page[REAL_PAGE] ?? page).evaluate(`(${probe})((${pageHelpers})(), ${JSON.stringify(arg ?? null)})`);
}
