// In-page helpers the laws share: colours as the browser paints them, and boxes as their
// scrolling and clipping ancestors let them through. Runs inside the page, given the
// shared helper set `h`; it refers to nothing outside itself.

/**
 * @param {object} h the shared helper set
 * @returns {object} paint helpers, passed to the laws as `c.p`
 */
export function paintHelpers(h) {
  const colours = colourHelpers();
  return { ...colours, ...boxHelpers(h, colours.rgba) };
}

/** Colours as sRGB bytes, laid over one another, and their contrast. */
export function colourHelpers() {
  // Let the browser turn any colour space into sRGB bytes.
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
  return { rgba, over, luminance, contrast, ground };
}

/** Boxes: hidden for screen readers, clipped, covered, crossing, and readable text. */
export function boxHelpers(h, rgba) {
  // Hidden for screen readers only: the usual 1 px box or a clip.
  const srOnly = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return (r.width <= 1 && r.height <= 1) || cs.clipPath === "inset(50%)" || cs.clip === "rect(0px, 0px, 0px, 0px)";
  };
  // The part of a box that its scrolling or clipping ancestors let through. A run of text
  // is also cut by its own element (`self`), which a control's box is not.
  const clipped = (el, rect, self = false) => {
    let [left, top, right, bottom] = [rect.left, rect.top, rect.right, rect.bottom];
    let escaped = !self && getComputedStyle(el).position === "fixed";
    for (let node = self ? el : el.parentElement; node && node !== document.body && !escaped; node = node.parentElement) {
      const cs = getComputedStyle(node);
      escaped = cs.position === "fixed"; // a fixed box is not clipped by what is above it
      if (cs.overflowX === "visible" && cs.overflowY === "visible") continue;
      const outer = node.getBoundingClientRect();
      [left, top] = [Math.max(left, outer.left), Math.max(top, outer.top)];
      [right, bottom] = [Math.min(right, outer.right), Math.min(bottom, outer.bottom)];
    }
    return { left, top, right, bottom, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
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
        const hgt = Math.min(ra.bottom, rb.bottom) - top;
        if (w > least && hgt > least) return { x: left + w / 2, y: top + hgt / 2, w, h: hgt, ra, rb };
      }
    }
    return null;
  };
  const inside = (a, b) => a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  const within = (el, hit) => Boolean(hit) && (hit === el || el.contains(hit));
  // Of two elements crossing at (x, y), the one painted in front there, then the other.
  const frontOf = (a, b, x, y) => {
    const hit = document.elementFromPoint(x, y);
    return within(a, hit) ? [a, b] : within(b, hit) ? [b, a] : [];
  };
  // Text a person can see: a non-empty run in a visible element that is not code or hidden.
  const readable = (node) => {
    const el = node.parentElement;
    return Boolean(node.textContent.trim() && el && !el.closest("script,style,noscript,template") && h.visible(el) && !srOnly(el));
  };
  // A picture, canvas or film painted under the middle of an element's box, before anything
  // filled: its colour is not the one its ancestors set.
  const PICTURE = "img,canvas,video,picture,svg image";
  // The hit test skips what the pointer passes through, and a picture behind text is often
  // made so (a canvas sky, a decorative photo). While the laws run in this task, every
  // element is made hit-testable; the style goes once the task ends.
  let hitAll = null;
  const everythingHit = () => {
    if (hitAll) return;
    hitAll = document.createElement("style");
    hitAll.textContent = "*, *::before, *::after { pointer-events: auto !important; }";
    document.documentElement.append(hitAll);
    queueMicrotask(() => {
      hitAll.remove();
      hitAll = null;
    });
  };
  const onPicture = (el) => {
    const r = el.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    // Off screen nothing can be hit: a picture whose box holds the text's centre counts.
    const holds = (pic, q = pic.getBoundingClientRect()) => !pic.contains(el) && x >= q.left && x <= q.right && y >= q.top && y <= q.bottom;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return [...document.querySelectorAll(PICTURE)].some((pic) => holds(pic));
    everythingHit();
    const stack = document.elementsFromPoint(x, y);
    for (const node of stack.slice(stack.findLastIndex((at) => el.contains(at)) + 1)) {
      if (node.matches(PICTURE)) return true;
      const cs = getComputedStyle(node);
      if (cs.backgroundImage !== "none") return true;
      if (rgba(cs.backgroundColor)[3] >= 0.999) return false;
    }
    return false;
  };

  return { srOnly, clipped, filledUpTo, crossOf, inside, frontOf, readable, onPicture };
}
