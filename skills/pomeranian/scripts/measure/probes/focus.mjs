// Laws of focus and modals: visible keyboard focus, focus never under a bar that stays
// put, focus kept inside an open modal (by
// its attributes or by the scrim it is drawn over), focus not lost when a press removes
// its control, focus on the first invalid field after a submit, and fields that refuse a
// paste. Functions taking `h` run inside the page; the others drive it from Node.

import { inPage } from "./helpers.mjs";

// The control each press landed on is kept until the next press or check: if the press
// removed, hid or disabled it and focus fell to the page, a keyboard user starts over.
// Presses are counted outside the page (`__pomeranianPress`), so a walk across several
// pages keeps its count. A press is a pointer going down or Enter or Space, so a label
// that forwards its click to its input counts once. Each press is sent out with what it
// landed on (its role and name, so an --agent-walk can be held to them), and a click no
// person made (a script's, with no real press just before it) is sent out too, whatever
// code the steps file used to make it. Installed as an init script.
export function pressTracker(h) {
  let last = null;
  let lastPressed = null;
  const lost = [];
  const gone = (el) => !el.isConnected || el.disabled || el.getAttribute("aria-disabled") === "true" || !el.getClientRects().length;
  const settleFocus = () => {
    const active = document.activeElement;
    if (last && gone(last) && (!active || active === document.body)) lost.push(h.name(last));
    last = null;
  };
  window.__pomeranianLastPressed = () => lastPressed;
  window.__pomeranianFocusLost = () => {
    settleFocus();
    return lost.splice(0);
  };
  const ROLES = `${h.CONTROL},[role=option],[role=menuitemcheckbox],[role=menuitemradio],[role=combobox],[role=slider],[role=treeitem],[role=gridcell],[role=searchbox],[role=textbox],[role=spinbutton]`;
  // From each press to the first change the page makes, kept for the walk to judge. A
  // press that changes nothing the page can observe (a focus ring, a navigation) is not timed.
  const times = [];
  const watching = new Set();
  window.__pomeranianPressTimes = () => {
    for (const observer of watching) observer.disconnect();
    watching.clear();
    return times.splice(0);
  };
  const timePress = (what) => {
    const start = performance.now();
    const observer = new MutationObserver(() => {
      observer.disconnect();
      watching.delete(observer);
      requestAnimationFrame(() => times.push({ what, ms: Math.round(performance.now() - start) }));
    });
    watching.add(observer);
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    // A press that changed nothing in three seconds is not timed against a later, unrelated change.
    setTimeout(() => (observer.disconnect(), watching.delete(observer)), 3000);
  };
  let lastReal = 0;
  const press = (event) => {
    settleFocus();
    last = event.target?.closest?.(`${h.CONTROL},[role=option]`) ?? null;
    lastPressed = last ?? lastPressed;
    const on = event.type === "keydown" ? document.activeElement : event.target;
    const control = on?.closest?.(ROLES) ?? null;
    timePress(h.label(control ?? on));
    window.__pomeranianPress?.({
      role: Boolean(control),
      name: Boolean(control && h.accessibleText(control)),
      what: h.label(control ?? on),
    });
  };
  const real = (event) => event.isTrusted && (lastReal = Date.now());
  addEventListener("pointerdown", (event) => real(event) && event.isPrimary && press(event), true);
  // Typing is not pressing: a space inside a text field is a letter, not a press.
  const typing = (el) =>
    el?.isContentEditable ||
    el?.matches?.(
      "textarea,input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=file],[type=range],[type=color])",
    );
  const key = (event) =>
    real(event) && !event.repeat && (event.key === "Enter" || (event.key === " " && !typing(event.target))) && press(event);
  addEventListener("keydown", key, true);
  addEventListener("input", real, true);
  // A library that forwards a real press (a label to its field, a button to a file
  // picker) clicks by script just after it: that is still the person's press.
  addEventListener(
    "click",
    (event) => {
      if (event.isTrusted || Date.now() - lastReal < 500 || event.target?.matches?.("input[type=file]")) return;
      window.__pomeranianScripted?.(h.label(event.target));
    },
    true,
  );
}

// How each tab stop looks where focus could show, and which one has focus.
function focusLooks(h) {
  const stops = [...document.querySelectorAll(h.FOCUSABLE)]
    .filter((el) => !el.disabled && h.shown(el, false) && el.getBoundingClientRect().width > 0)
    .slice(0, 40);
  const look = (el) => {
    const cs = getComputedStyle(el);
    const outline = cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0 ? cs.outlineWidth + cs.outlineColor : "none";
    return [outline, cs.boxShadow, cs.borderColor, cs.backgroundColor, cs.textDecorationLine].join("|");
  };
  // A ring is often drawn by the wrapper around a field, so the wrapper is read too.
  const lookAround = (el) => look(el) + (el.parentElement ? `/${look(el.parentElement)}` : "");
  const index = stops.indexOf(document.activeElement);
  return { looks: stops.map(lookAround), index, name: index === -1 ? null : h.name(document.activeElement, 30, true) };
}

// The focused control wholly under a bar that stays put (position fixed or sticky): the
// keyboard is on something the person cannot see. Read at the control's corners and
// centre once the scroll that focus started has stopped (the control holds its place for
// three frames; one still moving after 2 s is not judged). A bar is something painted: a
// layer with no ground of its own, such as an empty toast area, covers nothing. A cover
// over most of the window is a scrim, which the modal laws judge; a control in the bar
// itself is in view.
async function focusCovered(h) {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const until = performance.now() + 2000;
  for (let was = NaN, same = 0; same < 3;) {
    if (performance.now() > until) return null;
    const { top } = el.getBoundingClientRect();
    same = top === was ? same + 1 : 0;
    was = top;
    await new Promise(requestAnimationFrame);
  }
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2 || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) return null;
  const bar = (x, y) => {
    const top = document.elementFromPoint(x, y);
    if (!top || el.contains(top) || top.contains(el)) return null;
    let painted = /^(img|svg|video|canvas)$/i.test(top.tagName);
    for (let node = top; node && node !== document.body; node = node.parentElement) {
      const cs = getComputedStyle(node);
      const ground = cs.backgroundColor.match(/[\d.]+/g) ?? [];
      painted ||= (ground.length > 3 ? Number(ground[3]) : ground.length ? 1 : 0) > 0 || cs.backgroundImage !== "none";
      painted ||= Boolean(cs.backdropFilter && cs.backdropFilter !== "none");
      if (cs.position !== "fixed" && cs.position !== "sticky") continue;
      if (!painted) return null;
      const box = node.getBoundingClientRect();
      return node.contains(el) || box.width * box.height > 0.5 * innerWidth * innerHeight ? null : node;
    }
    return null;
  };
  const xs = [r.left + 1, (r.left + r.right) / 2, r.right - 1];
  const ys = [r.top + 1, (r.top + r.bottom) / 2, r.bottom - 1];
  const bars = xs.flatMap((x) => ys.map((y) => bar(x, y)));
  return bars.every(Boolean) ? `${h.name(el, 30, true)} is under ${h.label(bars[0])}` : null;
}

/**
 * Tabs through every stop.
 * @returns {Promise<{missing: string[], covered: string[]}>} the stops whose look does not
 *   change with focus, and those that take focus wholly under a bar that stays put
 */
export async function keyboardPass(page) {
  const before = await inPage(page, focusLooks);
  const missing = new Set();
  const covered = new Set();
  for (let i = 0; i < before.looks.length; i++) {
    await page.keyboard.press("Tab");
    const now = await inPage(page, focusLooks);
    if (now.index !== -1 && now.looks[now.index] === before.looks[now.index]) missing.add(now.name);
    const under = await inPage(page, focusCovered);
    if (under) covered.add(under);
  }
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    scrollTo(0, 0);
  });
  return { missing: [...missing], covered: [...covered] };
}

// An open modal owns the keyboard: focus left behind it types into what the person cannot
// see. A dialog drawn over a scrim (a fixed layer over most of the window that dims or
// blurs it) is modal to the eye, whatever its attributes. Each modal to walk is marked.
export function modalState(h) {
  const seen = (el) => h.visible(el);
  const modals = [
    ...document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], dialog'),
  ].filter((d) => (d.tagName !== "DIALOG" || d.matches(":modal")) && seen(d));
  const active = document.activeElement;
  const outside = modals.length && !modals.some((d) => d.contains(active));
  const trapped = outside ? [`focus is on ${h.name(active, 30, true)}, outside ${h.name(modals[0], 30, true)}`] : [];
  const scrims = [...document.querySelectorAll("body *")].filter((el) => {
    const st = getComputedStyle(el);
    if (st.position !== "fixed" || !seen(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.width * r.height < 0.9 * innerWidth * innerHeight) return false;
    const tint = st.backgroundColor.match(/[\d.]+/g);
    const alpha = tint ? (tint.length > 3 ? Number(tint[3]) : 1) : 0;
    return (alpha > 0.05 && alpha < 1) || (st.backdropFilter && st.backdropFilter !== "none");
  });
  const dialogs = scrims.length ? [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')] : [];
  const overScrim = dialogs.filter((d) => seen(d) && !scrims.some((sc) => sc.contains(d)));
  const walkable = [...new Set([...modals, ...overScrim])];
  walkable.forEach((d, i) => d.setAttribute("data-pomeranian-modal", String(i)));
  return { trapped, walk: walkable.length };
}

// Where focus settles after a Tab in an open modal: inside it, or somewhere else, named.
// Settled is on one element for two frames and not on a focus guard (a hidden or zero-size
// sentinel a modal puts on each side, which hands focus back on its own); a busy machine
// may take a while, so the wait is capped at 1.5 s, or 6 s while focus is still on a guard.
function settledModalFocus() {
  const guard = (a) => {
    const r = a.getBoundingClientRect();
    return a !== document.body && (a.getAttribute("aria-hidden") === "true" || (r.width <= 1 && r.height <= 1));
  };
  const read = () => {
    const a = document.activeElement;
    // A native modal <dialog> makes the page inert; Tab past its last control goes to the
    // browser's own controls, which the page reads as body: that is not an escape.
    const native = !!document.querySelector("dialog[data-pomeranian-modal]:modal");
    const inside =
      [...document.querySelectorAll("[data-pomeranian-modal]")].some((d) => d.contains(a)) || (native && (!a || a === document.body));
    const text = (a?.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30);
    return { inside, name: `${a ? a.tagName.toLowerCase() : "nothing"} "${text}"` };
  };
  return new Promise((resolve) => {
    let last = null;
    let frames = 0;
    let done = false;
    const finish = () => {
      if (!done) resolve(read());
      done = true;
    };
    // Still on a guard at the cap, the modal has not handed focus back yet: that is a slow
    // machine, not an escape, so it is given until 6 s before it is read as it stands.
    let waited = 0;
    const cap = () => {
      waited += 1500;
      if (waited < 6000 && document.activeElement && guard(document.activeElement)) setTimeout(cap, 1500);
      else finish();
    };
    setTimeout(cap, 1500);
    const tick = () => {
      const a = document.activeElement;
      frames = a === last ? frames + 1 : 0;
      last = a;
      if (frames >= 2 && !(a && guard(a))) finish();
      else if (!done) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/**
 * Tab and Shift+Tab through an open modal, letting focus settle each time, then put focus
 * back where it was. Tab is not a press, so the walk's budget is untouched.
 * @returns {Promise<string[]>} where focus escaped to, if it did
 */
export async function walkModal(page) {
  await page.evaluate(() => (window.__pomeranianTabFrom = document.activeElement));
  const trapped = [];
  for (let i = 0; i < 24 && !trapped.length; i++) {
    await page.keyboard.press(i < 12 ? "Tab" : "Shift+Tab");
    const where = await page.evaluate(settledModalFocus);
    const presses = `${i + 1} ${i === 0 ? "press" : "presses"}`;
    if (!where.inside) trapped.push(`after ${presses} of Tab focus reached ${where.name} behind the open dialog`);
  }
  await page.evaluate(() => {
    document.querySelectorAll("[data-pomeranian-modal]").forEach((d) => d.removeAttribute("data-pomeranian-modal"));
    window.__pomeranianTabFrom?.focus?.({ preventScroll: true });
  });
  return trapped;
}

// After a submit with an error: the first field marked invalid in the form that was sent,
// and where focus is. The form is the one `scope` names, else the one holding the focused
// or the last pressed element, else the page. Read from aria-invalid and :invalid, without
// firing the invalid event.
export function firstErrorFocus(h, scope) {
  const name = (el) => (el ? h.tag(el) : "nothing");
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

// Fields that refuse a paste: a paste is cancelled and nothing was put in instead (a code
// field that spreads a pasted code over its boxes cancels the paste and fills them). The
// paste mixes letters and digits, so a field that keeps only one kind still shows a
// change, and it is read again a moment later for a field that fills itself afterwards.
// It types into the page, so it runs only on a page about to be closed.
export async function pasteBlocked() {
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
