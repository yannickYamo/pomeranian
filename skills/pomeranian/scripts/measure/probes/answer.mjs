// The answer the customer came for, named by the steps file (`await answer("#zone")`), must
// be seen on the first screen: wholly inside the first view at this width, and not covered
// by anything painted over it (a stamp, a badge, a bar that stays put), even one the
// pointer passes through. Runs inside the page; the scroll is put back afterwards.
// With `here` (`await seen("#total")` after a press) the view is read where the walk left it,
// never scrolled to the top: the result of a press is seen where the person is looking.

export function answerSeen(h, arg) {
  const { selector, here } = typeof arg === "string" ? { selector: arg, here: false } : arg;
  const el = document.querySelector(selector);
  if (!el) return { found: false };
  if (!h.visible(el)) return { found: true, hidden: `${h.name(el)} is not visible` };
  const back = [scrollX, scrollY];
  if (!here) window.scrollTo({ left: 0, top: 0, behavior: "instant" });
  const r = el.getBoundingClientRect();
  let outside = null;
  if (r.height > innerHeight) outside = `${h.name(el)} is taller than the window; name the figure or sentence itself`;
  else if (r.bottom > innerHeight + 1 || r.top < -1 || r.right > innerWidth + 1 || r.left < -1)
    outside = `${h.name(el)} spans ${Math.round(r.top)}–${Math.round(r.bottom)} px; ${here ? `the view shows 0–${innerHeight}` : `the first view ends at ${innerHeight}`} px`;

  // Where the words are, when it has any (its line boxes, cut to its own box, so a clipped
  // inner part such as a rolling digit's column stays out), else its box: points at a
  // fifth, a half and four fifths across and down each.
  const range = document.createRange();
  range.selectNodeContents(el);
  const lines = [...range.getClientRects()]
    .map((b) => h.box(Math.max(b.left, r.left), Math.max(b.top, r.top), Math.min(b.right, r.right), Math.min(b.bottom, r.bottom)))
    .filter((b) => b.width > 1 && b.height > 1);
  const boxes = lines.length ? lines : [r];
  // Everything is hit-tested for this read, so an overlay made with pointer-events: none
  // still counts as covering.
  const style = document.createElement("style");
  style.textContent = "* { pointer-events: auto !important; }";
  document.head.append(style);
  const paints = (o) => {
    if (!h.visible(o) || o instanceof SVGElement || /^(IMG|CANVAS|VIDEO|PICTURE|IFRAME)$/.test(o.tagName)) return h.visible(o);
    const s = getComputedStyle(o);
    const bg = s.backgroundColor.match(/[\d.]+/g);
    const opaque = bg && (bg.length < 4 || Number(bg[3]) > 0.05);
    const ownText = [...o.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    return opaque || s.backgroundImage !== "none" || ownText;
  };
  const covers = new Set();
  for (const b of boxes)
    for (const fx of [0.2, 0.5, 0.8])
      for (const fy of [0.2, 0.5, 0.8]) {
        const x = b.left + b.width * fx;
        const y = b.top + b.height * fy;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        const hit = document.elementFromPoint(x, y);
        if (!hit || hit === el || el.contains(hit) || hit.contains(el)) continue;
        if (paints(hit)) covers.add(h.name(hit, 32, true));
      }
  style.remove();
  window.scrollTo({ left: back[0], top: back[1], behavior: "instant" });
  return { found: true, outside, covered: covers.size ? `${h.name(el)} under ${[...covers].join(", ")}` : null };
}
