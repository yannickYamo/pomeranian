// Laws of the document and its layout: lang, title and viewport, zoom, the colour scheme, a
// page that scrolls sideways, text or a control past an edge, content above the top,
// and a link target landing under a sticky header. Each runs inside the page with the
// law context `c` (see laws.mjs) and refers to nothing outside itself.

export function documentLaws({ add, p }) {
  if (!document.documentElement.lang) add("fail", "page has no lang", "html");
  if (!document.title.trim()) add("fail", "page has no title", "head");
  const viewport = document.querySelector("meta[name=viewport]")?.content;
  if (viewport === undefined) add("fail", "no viewport meta", "head");
  // A person who needs larger text pinches to zoom: the page never takes that away.
  const most = Number(/maximum-scale\s*=\s*([\d.]+)/i.exec(viewport ?? "")?.[1] ?? 2);
  if (/user-scalable\s*=\s*(no|0|false)\b/i.test(viewport ?? "") || most < 2)
    add("fail", "the viewport meta blocks zoom (user-scalable=no, or maximum-scale under 2)", viewport);
  // A missing theme-color only leaves the browser's bar in its own colour: a warning. A dark
  // page that never says so gets light form controls, scrollbars and autofill: a failure.
  if (!document.querySelector("meta[name=theme-color]")) add("warn", "no theme-color meta", "head");
  const root = document.documentElement;
  const scheme = `${getComputedStyle(root).colorScheme} ${document.querySelector("meta[name=color-scheme]")?.content ?? ""}`;
  const pageGround = p.ground(document.body);
  if (pageGround && p.luminance(pageGround) < 0.1 && !/\bdark\b/.test(scheme)) {
    add("fail", "dark page without color-scheme: dark (form controls and scrollbars draw light)", "html");
  } else if (!/\b(light|dark)\b/.test(scheme)) add("warn", "color-scheme not set", "html");
}

export function sidewaysLaw(c) {
  const { add, h } = c;
  const root = document.documentElement;
  c.sideways = root.scrollWidth > innerWidth + 1;
  if (!c.sideways) return;
  const widest = [...document.querySelectorAll("body *")]
    .filter((el) => h.visible(el) && el.getBoundingClientRect().right > innerWidth + 1)
    .sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)
    .slice(0, 4)
    .map(h.label);
  add("fail", "page scrolls sideways", `scrollWidth ${root.scrollWidth} > ${innerWidth}; widest: ${widest.join(" | ")}`);
}

// Past the edge. A page that clips its overflow (overflow-x: hidden or clip on html or
// body) does not scroll sideways, but what runs past either edge (the left one on a
// right-to-left page) is still cut. So is text in a box that scrolls without showing it:
// no scrollbar, no role, no name.
export function pastEdge({ p, sideways }, el, rect, self) {
  const shown = p.clipped(el, rect, self);
  // Wholly off screen is parked (a drawer, a slide), not cut.
  if (!sideways && shown.width > 0 && shown.left < innerWidth - 1 && shown.right > innerWidth + 1) return "right";
  if (!sideways && shown.width > 0 && shown.right > 1 && shown.left < -1) return "left";
  if (rect.right <= shown.right + 1) return null;
  const onPurpose = (node, cs) =>
    cs.scrollbarWidth !== "none" || node.hasAttribute("role") || node.hasAttribute("aria-label") || node.hasAttribute("aria-labelledby");
  for (let node = self ? el : el.parentElement; node && node !== document.body; node = node.parentElement) {
    const cs = getComputedStyle(node);
    if (cs.overflowX === "visible" || rect.right <= node.getBoundingClientRect().right + 1) continue;
    // A box that hides its overflow is the cut-off check's; one that scrolls is judged here.
    return (cs.overflowX === "auto" || cs.overflowX === "scroll") && !onPurpose(node, cs) ? "box" : null;
  }
  return null;
}

export function edgeLaws(c) {
  const { add, h, p } = c;
  const edge = { right: new Map(), left: new Map(), box: new Map() };
  const note = (el, rect, self) => {
    const where = pastEdge(c, el, rect, self);
    if (where && !edge[where].has(el)) edge[where].set(el, rect);
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!p.readable(node)) continue;
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) if (line.width > 1) note(node.parentElement, line, true);
  }
  for (const el of document.querySelectorAll(h.CONTROL)) {
    if (h.visible(el) && !p.srOnly(el)) note(el, el.getBoundingClientRect(), false);
  }
  const pastScreen = "text or a control runs past the edge of the screen";
  for (const [el, r] of edge.right) add("fail", pastScreen, `${h.label(el)} to ${Math.round(r.right)} of ${innerWidth} px`);
  for (const [el, r] of edge.left) add("fail", pastScreen, `${h.label(el)} from ${Math.round(r.left)} px, left of the screen`);
  for (const [el] of edge.box)
    add("fail", "text wider than a box that scrolls without showing it (no scrollbar, role or name)", h.label(el));
}

export function aboveTopLaw({ add, h, p }) {
  if (scrollY !== 0) return;
  for (const el of document.querySelectorAll("body *")) {
    if (el.children.length || !el.textContent.trim() || !h.visible(el) || p.srOnly(el)) continue;
    const fixed = getComputedStyle(el).position === "fixed";
    // A skip link is reached by the keyboard; a bar parked by a transform slides in.
    const skipLink = el.closest("a[href^='#'],button");
    // So is text a scrolled pane holds above its own top: scrolling the pane back reaches it.
    let parked = false;
    for (let node = el; node && node !== document.body && !parked; node = node.parentElement) {
      parked = getComputedStyle(node).transform !== "none" || (node !== el && node.scrollTop > 0);
    }
    if (!fixed && !skipLink && !parked && el.getBoundingClientRect().bottom <= 0)
      add("fail", "content above the top cannot be reached", h.label(el));
  }
}

// A link to a part of the page lands that part under a sticky header unless the target
// keeps a margin. Which bar is the header is a reading of its geometry, so a warning.
export function anchorLaw({ add, h }) {
  const header = [...document.querySelectorAll("body *")].find((el) => {
    const cs = getComputedStyle(el);
    if (cs.position !== "sticky" && cs.position !== "fixed") return false;
    const r = el.getBoundingClientRect();
    return parseFloat(cs.top) <= 1 && r.top <= 1 && r.width >= innerWidth / 2 && r.height < innerHeight * 0.4 && h.visible(el);
  });
  if (!header) return;
  const covered = header.getBoundingClientRect().bottom;
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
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
