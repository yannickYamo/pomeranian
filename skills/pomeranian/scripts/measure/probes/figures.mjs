// Laws of pictures: every image has an alt attribute and a reserved size, so it neither
// goes unnamed nor shifts the layout when it loads; a named drawing is kept to be read. Runs inside the page with the law
// context `c` (see laws.mjs) and refers to nothing outside itself.

export function imageLaws({ add, h }) {
  for (const img of document.querySelectorAll("img")) {
    if (!h.visible(img)) continue;
    if (!img.hasAttribute("alt")) add("fail", "image has no alt attribute", h.label(img));
    const reserved = img.getAttribute("width") || img.style.aspectRatio || getComputedStyle(img).aspectRatio !== "auto";
    if (!reserved) add("warn", "image without reserved size (layout shift)", h.label(img));
  }
}

/**
 * A drawing that carries meaning (a canvas or an svg with a name, larger than an icon) is
 * kept with its box in the window, for the measure to read from the pixels how far it
 * stands out from its own ground (pixels.mjs).
 */
export function drawingLaw({ h, out }) {
  const named = (el) => el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.querySelector(":scope > title");
  for (const el of document.querySelectorAll("canvas,svg")) {
    if (!h.visible(el) || !named(el) || el.closest("[aria-hidden=true]")) continue;
    const r = el.getBoundingClientRect();
    const box = [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right), Math.min(innerHeight, r.bottom)].map(Math.round);
    if (box[2] - box[0] >= 120 && box[3] - box[1] >= 120) (out.drawings ||= []).push({ label: h.label(el), box });
  }
}
