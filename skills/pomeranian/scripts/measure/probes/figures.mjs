// Laws of pictures: every image has an alt attribute and a reserved size, so it neither
// goes unnamed nor shifts the layout when it loads. Runs inside the page with the law
// context `c` (see laws.mjs) and refers to nothing outside itself.

export function imageLaws({ add, h }) {
  for (const img of document.querySelectorAll("img")) {
    if (!h.visible(img)) continue;
    if (!img.hasAttribute("alt")) add("fail", "image has no alt attribute", h.label(img));
    const reserved = img.getAttribute("width") || img.style.aspectRatio || getComputedStyle(img).aspectRatio !== "auto";
    if (!reserved) add("warn", "image without reserved size (layout shift)", h.label(img));
  }
}
