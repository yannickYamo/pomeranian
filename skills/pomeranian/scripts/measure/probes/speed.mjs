// Laws of speed: the layout shift reaching a state, the time from a press to the first
// change (Doherty), and the signs that a page is still loading. The probes run inside
// the page and refer to nothing outside themselves.

// A layout-shift total kept on the page, so a state reached by steps can be read too.
// Installed as an init script.
// A field filled in one go (paste, autofill, a steps file's fill) fires `input` but no key
// press, so the browser does not mark the shift it causes as after input: an `input` event
// opens the same 500 ms the browser gives a key press.
export function watchLayoutShift() {
  window.__pomeranianShift = 0;
  let lastInput = -Infinity;
  addEventListener("input", (event) => (lastInput = event.timeStamp), true);
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        // A shift before the input, or more than 500 ms after it, was not caused by it.
        const sinceInput = entry.startTime - lastInput;
        if (!entry.hadRecentInput && !(sinceInput >= 0 && sinceInput <= 500)) window.__pomeranianShift += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch {
    // layout-shift entries are not supported in this browser
  }
}

// The shift since the last reading, which starts the count again.
export function takeShift() {
  const total = window.__pomeranianShift || 0;
  window.__pomeranianShift = 0;
  return total;
}

// Milliseconds from a press to the first change in the page; -1 when the selector is absent.
export function pressToChange(selector) {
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
// on something finished.
export function busyProbe(h, patterns) {
  const shown = (el) => h.shown(el) && h.sized(el.getBoundingClientRect());
  const sure = new Set();
  const likely = new Set();
  for (const signs of ['[aria-busy="true"]', "progress:not([value])", '[role="progressbar"]:not([aria-valuenow])']) {
    for (const el of document.querySelectorAll(signs)) if (shown(el)) sure.add(h.name(el));
  }
  // A short line that is only a loading message, with its ellipsis: "Updating…", "Loading data...".
  // The patterns are built from the project's words (measure/limits.mjs, `loadingPatterns`).
  const message = new RegExp(patterns.message, "iu");
  const line = new RegExp(patterns.line, "u");
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent.replace(/\s+/g, " ").trim();
    if (text.length <= 48 && (message.test(text) || line.test(text)) && node.parentElement && shown(node.parentElement))
      sure.add(h.name(node.parentElement));
  }
  const loadingClass = /(^|[-_])(skeleton|spinner|loader|loading)($|[-_])/i;
  for (const el of document.querySelectorAll("[class]")) {
    if (typeof el.className !== "string") continue;
    if (el.className.split(/\s+/).some((token) => loadingClass.test(token)) && shown(el)) likely.add(h.name(el));
  }
  return { sure: [...sure].slice(0, 20), likely: [...likely].slice(0, 20) };
}
