// What any product could have: the parts of a screen that were borrowed, not made for this
// product. Emoji standing in for icons, a stock icon set, a first screen whose only picture
// is a gradient, cards that differ only in their words, gradient text, and words that would
// fit any product. Read only with --before, on an existing product, as INFO lines: they
// are what to improve, never a failing check, since a work screen may keep its icon set.
// Each also names a picture slot: a place a picture made for this product would serve.
// Runs inside the page with the law context `c` and refers to nothing outside itself.

export function borrowedLaw({ add, h, opts }) {
  if (!opts.before) return;
  const own = (el) =>
    [...el.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join("")
      .trim();
  const said = (el) => `"${own(el).replace(/\s+/g, " ").slice(0, 48)}"`;
  const texts = [...document.querySelectorAll("h1,h2,h3,h4,p,li,a,button,span,div,label,td,th,b,strong")].filter(
    (el) => own(el) && h.visible(el),
  );
  const slot = (what) => add("info", "picture slot", what);

  const emoji = texts.filter((el) => /^\p{Extended_Pictographic}/u.test(own(el)) || /\p{Extended_Pictographic}️?$/u.test(own(el)));
  for (const el of emoji) add("info", "borrowed: emoji standing in for icons", said(el));

  const SETS = {
    Lucide: 'svg[class*="lucide"]',
    Heroicons: 'svg[class*="heroicon"], svg[data-slot="icon"]',
    Tabler: 'svg[class*="tabler"]',
    Feather: 'svg[class*="feather"]',
    "Font Awesome": 'svg[data-icon], i[class*="fa-"], span[class*="fa-"]',
    "Bootstrap Icons": 'i[class^="bi-"], i[class*=" bi-"]',
    "Material Icons": '[class*="material-icons"], [class*="material-symbols"]',
    Phosphor: 'i[class^="ph-"], i[class^="ph "], svg[class*="phosphor"]',
    Iconify: "iconify-icon, .iconify",
  };
  let icons = emoji.length;
  for (const [set, selector] of Object.entries(SETS)) {
    const found = [...document.querySelectorAll(selector)].filter((el) => h.visible(el)).length;
    if (found) add("info", "borrowed: a stock icon set", `${set}, ${found} icon(s)`);
    icons += found;
  }
  if (icons) slot(`${icons} icon(s): the objects of this product's day, drawn as one set`);

  // The first screen: a wide gradient and no picture on it.
  const big = (el, w, hgt) => {
    const r = el.getBoundingClientRect();
    return r.width >= w && r.height >= hgt && r.top < innerHeight && r.bottom > 0;
  };
  const gradient = (el) => getComputedStyle(el).backgroundImage.includes("gradient");
  // A repeating gradient is a texture (ruled paper, a grid), not a wash standing in for a picture.
  const washed = (el) => gradient(el) && !getComputedStyle(el).backgroundImage.includes("repeating-");
  const pictured = [...document.querySelectorAll("img,video,canvas,svg,picture")].some((el) => h.visible(el) && big(el, 120, 120));
  const wash = [...document.querySelectorAll("header,section,main,div")].find(
    (el) => h.visible(el) && big(el, innerWidth * 0.6, innerHeight * 0.3) && washed(el),
  );
  if (wash && !pictured) {
    add("info", "borrowed: the first screen's only picture is a gradient", h.label(wash));
    slot("the first screen: one scene from where and when this product is used");
  } else if (!pictured && document.body.scrollHeight > innerHeight * 1.5) slot("the first screen has no picture");

  for (const el of texts)
    if (getComputedStyle(el).backgroundClip === "text" && gradient(el)) add("info", "borrowed: gradient text", said(el));

  // Cards that differ only in their words: the same shape three times or more, no picture in any.
  const shape = (el) => `${el.tagName}.${el.className}|${[...el.children].map((child) => child.tagName).join(",")}`;
  for (const parent of document.querySelectorAll("section,div,ul,ol,main")) {
    const cards = [...parent.children].filter((el) => h.visible(el) && el.children.length && big(el, 120, 80));
    if (cards.length < 3 || new Set(cards.map(shape)).size > 1) continue;
    // Cards sit side by side; the rows of a list, one under the other, are a list and stay plain.
    const tops = cards.map((el) => Math.round(el.getBoundingClientRect().top));
    if (new Set(tops).size === tops.length) continue;
    if (cards.some((el) => el.querySelector("img,video,canvas,picture") || [...el.querySelectorAll("svg")].some((svg) => big(svg, 64, 64))))
      continue;
    add("info", "borrowed: cards that differ only in their words", `${cards.length} × ${h.label(cards[0])}`);
    slot(`${cards.length} card(s) at ${h.label(cards[0])}: a different picture or figure each`);
  }

  const ANY =
    /supercharge|seamless|unlock (the|your)|elevate your|all[- ]in[- ]one|next[- ]level|welcome back|revolutioni[sz]e|effortless|cutting[- ]edge|game[- ]chang|everything (you|your team) needs?|build faster|powerful (yet|and) simple|leverag\w* synerg|unlock the (full )?power/i;
  for (const el of texts) if (ANY.test(own(el))) add("info", "borrowed: words any product could say", said(el));
}
