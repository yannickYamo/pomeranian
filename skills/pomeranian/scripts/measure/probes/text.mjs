// Laws of text and contrast: WCAG AA contrast, text under 12 px, text cut off by its box,
// text on other text, the type scale, words above the fold and the rows of the main
// heading. Each runs inside the page with the law context `c` (see laws.mjs) and refers
// to nothing outside itself.

// The ancestor that cuts a line of text short, if any: one that hides its overflow and
// does not scroll. A line's box is taller than its ink, so a sliver off the top or
// bottom is not a cut.
export function cutBy(el, line) {
  const hides = (value) => value === "hidden" || value === "clip";
  const scrolls = (value) => value === "auto" || value === "scroll";
  for (let node = el; node && node !== document.body; node = node.parentElement) {
    const cs = getComputedStyle(node);
    if (scrolls(cs.overflowX) || scrolls(cs.overflowY)) return null;
    const outer = node.getBoundingClientRect();
    if (outer.width <= 1 && outer.height <= 1) return null; // hidden on purpose, for screen readers
    const acrossX = hides(cs.overflowX) && (line.right > outer.right + 2 || line.left < outer.left - 2);
    const slack = 0.25 * line.height;
    const acrossY = hides(cs.overflowY) && (line.bottom > outer.bottom + slack || line.top < outer.top - slack);
    // Part of the line shows and part is cut inside the screen: never meant, unlike a slide
    // hidden whole or a strip that moves past the screen's edge.
    // The cut edge itself lies inside the screen.
    const inside =
      (line.right > outer.right + 2 && outer.right < innerWidth - 2) ||
      (line.left < outer.left - 2 && outer.left > 2) ||
      (line.bottom > outer.bottom + slack && outer.bottom < innerHeight - 2) ||
      (line.top < outer.top - slack && outer.top > 2);
    const partial = inside && line.left < outer.right && line.right > outer.left && line.top < outer.bottom && line.bottom > outer.top;
    if (acrossX || acrossY)
      return { node, partial, ellipsis: acrossX && cs.textOverflow === "ellipsis", clamped: cs.webkitLineClamp !== "none" };
    if (cs.position === "fixed") return null;
  }
  return null;
}

// One run of text on screen: its words, its lines for the text-on-text check, and
// whether its box cuts it.
export function readRun(c, node, range) {
  const { add, h, p, text } = c;
  const el = node.parentElement;
  const box = range.getBoundingClientRect();
  if (box.width < 1 || box.height < 1) return false; // text set to no size is not shown
  if (p.rgba(getComputedStyle(el).color)[3] === 0) return false; // nor is text with no ink
  const onScreen = box.top < innerHeight && box.bottom > 0 && box.left < innerWidth && box.right > 0;
  const chrome = el.closest("a,button,nav,label,th,select,option,code,pre,[role=tab],[role=menuitem]");
  if (onScreen && !chrome) text.words += (node.textContent.trim().match(/[A-Za-zÀ-ɏ][A-Za-zÀ-ɏ'’-]+/g) || []).length;
  if (onScreen) {
    // One box per line of the run, each cut to what its scrolling ancestors show.
    const lines = [...range.getClientRects()].map((r) => p.clipped(el, r)).filter((r) => r.width > 2 && r.height > 2);
    if (lines.length) text.blocks.push({ el, lines });
  }
  const cut = text.cutWarned.has(el) ? null : [...range.getClientRects()].map((line) => cutBy(el, line)).find(Boolean);
  if (cut) text.cutWarned.add(el);
  // A hidden-from-readers figure (a rolling digit column) is clipped on purpose; its words are read elsewhere.
  const effect = el.closest('[aria-hidden="true"]');
  if (cut && !cut.ellipsis && !cut.clamped && !effect)
    add(cut.partial ? "fail" : "warn", cut.partial ? "text is cut off part way by its box" : "text is cut off by its box", h.label(el));
  else if (cut?.ellipsis && !cut.node.title && !cut.node.getAttribute("aria-label")) {
    add("info", "text shortened with an ellipsis and no way to read the rest", h.label(el));
  }
  return true;
}

// Text over a picture, a canvas, a film or a gradient has no one colour behind it. Its own
// lines on screen are kept, with its ink, for the measure to read the pixels behind them
// (pixels.mjs); text off screen, or past the first 60, is left to the eye.
export function pictured({ h, p, text }, el, cs, needed) {
  const lines = [];
  const range = document.createRange();
  for (const node of el.childNodes) {
    if (node.nodeType !== 3 || !node.textContent.trim()) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      const box = p.clipped(el, r, true);
      const [left, top] = [Math.max(0, box.left), Math.max(0, box.top)];
      const [right, bottom] = [Math.min(innerWidth, box.right), Math.min(innerHeight, box.bottom)];
      if (right - left > 2 && bottom - top > 2) lines.push([left, top, right, bottom].map(Math.round));
    }
  }
  if (!lines.length || text.pictured.length >= 60) return void text.unjudged++;
  let opacity = 1;
  for (let node = el; node && node.nodeType === 1; node = node.parentElement) opacity *= parseFloat(getComputedStyle(node).opacity);
  const ink = p.rgba(cs.color);
  el.setAttribute("data-pomeranian-ink", "");
  text.pictured.push({ label: h.label(el), ink: [ink[0], ink[1], ink[2], ink[3] * opacity], needed, lines });
}

// Size and contrast, once per element.
export function readElement(c, el) {
  const { add, h, p, text } = c;
  const cs = getComputedStyle(el);
  const size = Math.round(parseFloat(cs.fontSize) * 100) / 100;
  const drawn = el.closest("svg"); // a drawing's text scales with the drawing
  if (!drawn && !text.sizes.has(size)) text.sizes.set(size, h.label(el));
  if (size < 12 && !drawn) add("warn", "text under 12 px", `${h.label(el)} at ${size}px`);
  // Disabled, or behind an open modal where the page is inert: its contrast is not judged.
  if (el.closest("[disabled],[aria-disabled=true]") || h.behindModal(el) || h.covered(el)) return;
  const bg = p.ground(el);
  const needed = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700) ? 3 : 4.5;
  if (!bg || p.onPicture(el)) return pictured(c, el, cs, needed);
  let opacity = 1;
  for (let node = el; node && node.nodeType === 1; node = node.parentElement) opacity *= parseFloat(getComputedStyle(node).opacity);
  const ink = p.rgba(cs.color);
  const ratio = p.contrast(p.over([ink[0], ink[1], ink[2], ink[3] * opacity], bg), bg);
  text.judged++;
  if (ratio + 0.005 < needed) add("fail", "text contrast under WCAG AA", `${h.label(el)} is ${ratio.toFixed(2)}:1, needs ${needed}:1`);
}

export function textLaws(c) {
  c.text = { seen: new Set(), cutWarned: new Set(), sizes: new Map(), blocks: [], pictured: [], unjudged: 0, words: 0, judged: 0 };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!c.p.readable(node)) continue;
    range.selectNodeContents(node);
    const el = node.parentElement;
    if (!readRun(c, node, range) || c.text.seen.has(el)) continue;
    c.text.seen.add(el);
    readElement(c, el);
  }
}

// A page that drew nothing would pass every check below by having nothing to check.
export function contentCounts(c) {
  const { add, h, opts, targets, text } = c;
  const pictures = [...document.querySelectorAll("img,canvas,svg,video")].filter((el) => h.visible(el)).length;
  const shadows = [...document.querySelectorAll("body *")].filter((el) => el.shadowRoot).length;
  if (shadows) add("info", "components with a shadow root, whose insides were not measured", String(shadows));
  if (!text.seen.size && !targets.length && !pictures && !shadows)
    add("fail", "nothing rendered to measure", "no visible text, controls or pictures");
  add("info", "measured", `${targets.length} controls, ${text.seen.size} text elements, ${text.judged} judged for contrast`);
  if (text.unjudged) add("info", "text on a picture or gradient off screen (check contrast by eye)", String(text.unjudged));
  if (text.pictured.length) c.out.pictured = text.pictured;
  const budget = opts.decision ? opts.limits.decisionWords : opts.limits.proseWords;
  add(text.words > budget ? "warn" : "info", `words of prose above the fold (budget ${budget})`, String(text.words));
}

// Text on text: two runs of text whose boxes cross with nothing opaque between them.
// Text scrolled out of a pane, or under a filled panel, is covered, not colliding.
// A line's box is taller than its ink, so two lines set tight share a few pixels: only a
// crossing deeper than a quarter of the taller line is a collision.
export function textOnTextLaw({ add, h, p, text }) {
  const texts = text.blocks.slice(0, 500);
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i].el;
      const b = texts[j].el;
      if (a === b || a.contains(b) || b.contains(a)) continue;
      const at = p.crossOf(texts[i].lines, texts[j].lines, 3);
      if (!at || at.h <= 0.25 * Math.max(at.ra.height, at.rb.height)) continue;
      // Whichever is painted in front where they cross. Under something else, neither is
      // seen there; on a filled panel of its own, the front one covers the other.
      const [front, behind] = p.frontOf(a, b, at.x, at.y);
      if (!front || p.filledUpTo(front, behind, at.x, at.y)) continue;
      add("warn", "text sits on other text", `${h.label(a)} and ${h.label(b)}`);
    }
  }
}

export function typeScaleLaw({ add, h, opts, targets, text }) {
  const { sizes } = text;
  // A field's text is not a text node, so its size is read from the field.
  for (const el of targets) {
    if (!el.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select")) continue;
    const size = Math.round(parseFloat(getComputedStyle(el).fontSize) * 100) / 100;
    if (opts.phone && size === 16) continue; // the size a phone field must have, whatever the scale
    if (!sizes.has(size)) sizes.set(size, h.label(el));
  }
  const used = [...sizes.keys()].sort((a, b) => a - b);
  if (opts.scale) {
    const off = used.filter((size) => !opts.scale.some((step) => Math.abs(step - size) < 0.26));
    for (const size of off) add("warn", "type size off the project's scale", `${size}px on ${sizes.get(size)}`);
  }
  // A public page carries a display scale on purpose, so only a tool or an app is warned.
  const many = !opts.scale && !opts.publicPage && used.length > opts.limits.typeSizes;
  add(many ? "warn" : "info", "distinct type sizes on the page (a scale has few)", `${used.length}: ${used.join(", ")} px`);
}

export function headingRows({ add, h }) {
  const h1 = document.querySelector("h1");
  if (!h1 || !h.visible(h1)) return;
  const range = document.createRange();
  range.selectNodeContents(h1);
  const rows = new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 4)));
  add("info", "rows the main heading takes", String(rows.size));
}
