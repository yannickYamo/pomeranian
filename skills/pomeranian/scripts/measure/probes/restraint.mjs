// Restraint: the marks a screen carries that no one needs in order to act. A dialog opened
// over a dialog, the same badge on most rows, a sparkle standing for "smart", decoration
// typed into the words, help that repeats its label, text cut while there is room for it,
// a coloured side border, boxes three deep, and an empty state that flashes before the
// rows arrive. Two fail (the stacked dialog and the flash: both cost the person their
// place); the rest advise, since a direction may keep one on purpose. Each law is narrow by
// design: it names what it can prove and leaves the rest to the read (J-13, deslop-ui).
// The laws run inside the page with the law context `c` and refer to nothing outside it.

// Installed as an init script. It watches the first second and a half of a page for a line
// that reads as an empty state ("No messages yet") and is replaced by content within two
// seconds, with no press or key in between: the page said "nothing" before it knew. Kept on
// `window.__pomeranianEmptyFlash`. After that window it reads nothing, so a page that
// streams or animates pays nothing for it.
export function watchEmptyFlash() {
  if (document.contentType !== "text/html") return;
  const EMPTY = /^(no|nothing)\b[^.!?]{0,60}\b(yet|found|here|to show|to see)\.?$/i;
  const seen = new Map();
  const flashed = (window.__pomeranianEmptyFlash = []);
  let acted = false;
  for (const type of ["pointerdown", "keydown", "input"]) addEventListener(type, () => (acted = true), true);
  const said = (el) => (el.textContent || "").replace(/\s+/g, " ").trim();
  const there = (el) => el.isConnected && (!el.checkVisibility || el.checkVisibility()) && EMPTY.test(said(el));
  // A short text node in a small element: the only shape an empty state takes, and cheap to read.
  const readText = (node) => {
    const el = node.parentElement;
    const skip = !el || node.data.length > 80 || el.childNodes.length > 4 || seen.has(el);
    if (skip || el.closest("input,textarea,[contenteditable],[role=status],[role=alert]")) return;
    const home = el.parentElement?.closest("ul,ol,tbody,table,section,main,[role=list],[role=grid],div") ?? el.parentElement;
    if (home && there(el)) seen.set(el, { at: performance.now(), text: said(el).slice(0, 48), home, size: home.textContent.length });
  };
  const read = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return readText(node);
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(), n = 0; text && n < 400; text = walker.nextNode(), n += 1) readText(text);
  };
  const watch = () => {
    const now = performance.now();
    for (const [el, entry] of seen) {
      if (there(el) && now - entry.at < 2000) continue;
      seen.delete(el);
      // Replaced by content, not merely gone: its place now holds much more than it did.
      const grew = entry.home.isConnected && entry.home.textContent.length >= entry.size + 40;
      if (!there(el) && !acted && grew && flashed.length < 5) flashed.push(entry.text);
    }
    if (seen.size) setTimeout(watch, 100);
  };
  const observer = new MutationObserver((records) => {
    for (const record of records) for (const node of record.type === "childList" ? record.addedNodes : [record.target]) read(node);
    if (seen.size === 1) setTimeout(watch, 100);
  });
  observer.observe(document, { subtree: true, childList: true, characterData: true });
  document.addEventListener("DOMContentLoaded", () => {
    if (document.body) read(document.body);
    setTimeout(watch, 100);
    setTimeout(() => observer.disconnect(), 1500);
  });
}

/** The words an element holds itself, not its children's. */
export function ownWords(el) {
  return [...el.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

export function dialogLaws({ add, h }) {
  // A modal dialog opened over a modal dialog: Back, Escape and focus no longer say where
  // the person is. A popover, a menu or a notice that is not modal is not a second dialog.
  const modal = [...document.querySelectorAll('dialog[open],[role="dialog"],[role="alertdialog"]')].filter(
    (d) => h.visible(d) && (d.tagName === "DIALOG" ? d.matches(":modal") : d.getAttribute("aria-modal") === "true"),
  );
  // A wrapper and the panel inside it holding the same words are one dialog.
  const said = (d) => d.textContent.replace(/\s+/g, " ").trim();
  const own = modal.filter((d) => !modal.some((inner) => inner !== d && d.contains(inner) && said(inner) === said(d)));
  if (own.length > 1)
    add(
      "fail",
      "a dialog open over a dialog (one dialog: a step inside it, a picker in place, or undo)",
      own.map((d) => h.label(d)).join(" + "),
    );
  for (const text of window.__pomeranianEmptyFlash ?? [])
    add("fail", "an empty state flashed before the content arrived (hold the loading state until the answer is known)", `"${text}"`);
}

export function badgeLaw({ add, h, p }) {
  // The same badge on most rows: when every row is marked, the mark says nothing. The
  // usual state is plain words; the exception carries the badge.
  const badgeIn = (row) =>
    [...row.querySelectorAll("span,div,b,strong,em,small,mark,td")].find((el) => {
      const words = ownWords(el);
      if (!words || words.length > 24 || el.children.length > 1 || !h.visible(el)) return false;
      const style = getComputedStyle(el);
      const filled = p.rgba(style.backgroundColor)[3] > 0.05 || parseFloat(style.borderTopWidth) >= 1;
      return filled && parseFloat(style.borderTopLeftRadius) >= 3 && el.getBoundingClientRect().height <= 32;
    });
  const shape = (el) => `${el.tagName}.${typeof el.className === "string" ? el.className : ""}`;
  const LISTS = 'tbody,ul,ol,[role="list"],[role="rowgroup"],[role="grid"],[role="table"],div,section';
  const lists = [...document.querySelectorAll(LISTS)].filter((list) => {
    if (!list.matches("div,section") || list.hasAttribute("role")) return true;
    return list.children.length >= 4 && new Set([...list.children].map(shape)).size === 1;
  });
  const told = [];
  for (const list of lists.reverse()) {
    // The innermost list tells it once: its wrappers hold the same rows.
    if (told.some((inner) => list.contains(inner))) continue;
    const rows = [...list.children].filter((row) => h.visible(row) && !row.matches('[role="rowgroup"],thead,tbody'));
    if (rows.length < 4) continue;
    const counts = new Map();
    for (const mark of rows.map(badgeIn).filter(Boolean).map(ownWords)) counts.set(mark, (counts.get(mark) ?? 0) + 1);
    const [most, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
    if (n < 4 || n / rows.length < 0.6) continue;
    const where = `"${most}" on ${n} of ${rows.length} at ${h.label(list)}`;
    told.push(list);
    add("warn", "the same badge on most rows (plain words for the usual state; a badge for the exception)", where);
  }
}

export function sparkleLaw({ add, h }) {
  // A sparkle says "smart" and nothing else: the icon names what the press does. Read only
  // where the product drew it (an icon, a control's own label), never in a person's words.
  const ICONS =
    'svg[class*="sparkle" i],[data-icon*="sparkle" i],[data-lucide*="sparkle" i],i[class*="sparkle" i],use[href*="sparkle" i],img[src*="sparkle" i],img[alt*="sparkle" i]';
  const ligature = [...document.querySelectorAll('[class*="material-symbols"],[class*="material-icons"]')].filter(
    (el) => el.textContent.trim() === "auto_awesome",
  );
  const typed = [...document.querySelectorAll('button,a,h1,h2,h3,h4,label,[role="tab"],[role="menuitem"]')].filter((el) =>
    /[✨✦✧]/u.test(ownWords(el)),
  );
  const shown = [...document.querySelectorAll(ICONS), ...ligature, ...typed].filter((el) => h.visible(el.closest("svg") ?? el));
  const found = new Set(shown.map((el) => el.closest("button,a,h1,h2,h3,h4,label,li") ?? el.closest("svg") ?? el));
  for (const el of [...found].slice(0, 6)) add("warn", "a sparkle icon (the icon that names what it does, or none)", h.label(el));
}

export function typedDecorationLaw({ add, h }) {
  // Decoration typed into the words: characters that mean nothing, numbering dressed up
  // with a zero, and facts strung on a separator where a layout would say how they relate.
  const TAGS = "h1,h2,h3,h4,h5,h6,p,li,a,button,span,div,label,th,dt,legend,small,b,strong";
  const AWAY = "code,pre,kbd,samp,svg,time,table,input,textarea,[contenteditable],[role=grid]";
  const short = [...document.querySelectorAll(TAGS)].filter((el) => {
    const words = ownWords(el);
    return words && words.length <= 80 && !el.closest(AWAY) && h.visible(el);
  });
  const said = (el) => `"${ownWords(el).slice(0, 48)}"`;
  // A mark leading or closing a heading, a label or a list item; in a sentence ("see § 4") it is a reference.
  const MARK = /^[§¶❖◆◇❯➤➜▸▪■□]|[§¶❖◆◇❯➤➜▸▪■□]$/u;
  const marked = short.filter((el) => el.matches("h1,h2,h3,h4,h5,h6,li,dt,label,th,legend,button,a") && MARK.test(ownWords(el)));
  for (const el of marked.slice(0, 5)) add("warn", "a decorative character in the words", said(el));
  // "01", "02" as labels: a run from 01, alone or leading words; never a date, a time, a count or a phone number.
  const PAD =
    /^(?:step|no\.?|#|\/|\()?\s*(0[1-9])(?:[.):](?!\d)|\s*$|\s+(?!\d|%|am\b|pm\b|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|h\b|min|sec|s\b|days?|hours?))/i;
  const pad = (el) => ownWords(el).match(PAD)?.[1];
  const padded = short.filter(pad);
  const numbers = new Set(padded.map(pad));
  if (numbers.has("01") && numbers.has("02"))
    add("warn", "numbering padded with a zero (01, 02): a number, or no number", padded.slice(0, 3).map(said).join(", "));
  // Facts joined as equals. A trail of links (breadcrumbs, a footer) is a list, not a fact line.
  const joined = short.filter(
    (el) => /\S\s[·•|]\s\S/u.test(ownWords(el)) && !/[.?!]$/.test(ownWords(el)) && !el.closest('nav,footer,[aria-label*="breadcrumb" i]'),
  );
  for (const el of joined.slice(0, 5))
    add("warn", "words joined by a separator (the one a person acts on leads; the rest in its own place)", said(el));
  // Small labels in spaced capitals.
  const capitals = short.filter((el) => {
    const style = getComputedStyle(el);
    const words = ownWords(el);
    // One short word in capitals is an acronym (NASA, HTTPS), not a styled label.
    const acronym = !/\s/.test(words) && words.length <= 6 && words === words.toUpperCase();
    const upper = !acronym && (style.textTransform === "uppercase" || (words === words.toUpperCase() && /[A-Z]{4}/.test(words)));
    const size = parseFloat(style.fontSize);
    return upper && words.replace(/[^A-Za-z]/g, "").length >= 4 && size <= 13 && parseFloat(style.letterSpacing) / size >= 0.04;
  });
  for (const el of capitals.slice(0, 5)) add("warn", "a label in small spaced capitals (sentence case at the label size)", said(el));
}

export function helpTextLaw({ add, h }) {
  // Help on a field earns its line when it changes what the person types or decides (a
  // format, a limit, what happens next). Help that only says the label again, or help on
  // every field, is read by no one.
  const FILLER = new Set(
    "a an the your you of to for in on is are be this that it and or will we our my here please enter type add fill provide write choose select pick field input box value".split(
      " ",
    ),
  );
  const words = (text) => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => !FILLER.has(word));
  const FIELDS = "input:not([type=hidden],[type=submit],[type=button],[type=checkbox],[type=radio]),select,textarea";
  const fields = [...document.querySelectorAll(FIELDS)].filter((el) => h.visible(el));
  const HELP = '[data-slot="field-description"],[class*="hint" i],[class*="help" i],[class*="description" i]';
  const helpOf = (field) => {
    const ids = (field.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    const near = [field.previousElementSibling, field.nextElementSibling].filter((el) => el?.matches(HELP));
    const all = [...ids.map((id) => document.getElementById(id)), ...near];
    return all.find((el) => el && h.visible(el) && el.textContent.trim().length <= 120 && !el.matches('[role="alert"],[aria-live]'));
  };
  const helped = [];
  for (const field of fields) {
    const help = helpOf(field);
    if (!help || field.getAttribute("aria-invalid") === "true") continue;
    helped.push(field);
    const named = new Set(words(field.labels?.[0]?.textContent ?? field.getAttribute("aria-label") ?? ""));
    // Nothing in the help but the label's own words: no format, no limit, no consequence.
    if (named.size && !/\d/.test(help.textContent) && words(help.textContent).every((word) => named.has(word)))
      add(
        "warn",
        "help text that says its label again (cut it, or say the format, the limit or what happens next)",
        `"${help.textContent.trim().slice(0, 48)}"`,
      );
  }
  for (const form of new Set(helped.map((field) => field.closest("form,fieldset,[role=form],dialog,section,main") ?? document.body))) {
    const inside = fields.filter((field) => form.contains(field));
    if (inside.length < 3 || !inside.every((field) => helped.includes(field))) continue;
    const where = `${inside.length} fields at ${h.label(form)}`;
    add("warn", "every field carries help text (keep the lines that change what a person types; fold the rest behind a press)", where);
  }
}

export function cutTextLaw({ add, h }) {
  // Text cut with room to spare: use the width before truncating. Read where the room can
  // be proved: a row of boxes with free space, or a block alone in its parent.
  for (const el of document.querySelectorAll("p,span,a,dd,dt,li,h1,h2,h3,h4,div,label")) {
    const style = getComputedStyle(el);
    if (style.textOverflow !== "ellipsis" || el.scrollWidth <= el.clientWidth + 1 || !h.visible(el)) continue;
    const parent = el.parentElement;
    if (!parent || el.closest("table")) continue;
    const parentStyle = getComputedStyle(parent);
    const inner = parent.clientWidth - parseFloat(parentStyle.paddingLeft) - parseFloat(parentStyle.paddingRight);
    const row = /flex|grid/.test(parentStyle.display) && !/column/.test(parentStyle.flexDirection);
    const alone = [...parent.childNodes].every((node) => node === el || (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()));
    if (!row && !alone) continue;
    const used = row
      ? [...parent.children].reduce((sum, child) => sum + child.getBoundingClientRect().width, 0)
      : el.getBoundingClientRect().width;
    const free = inner - used - (row ? (parseFloat(parentStyle.columnGap) || 0) * (parent.children.length - 1) : 0);
    if (free >= 80)
      add("warn", "text cut while there is room for it (use the width before truncating)", `${h.label(el)}: ${Math.round(free)} px free`);
  }
}

export function boxLaws({ add, h, p }) {
  const width = (style, side) => parseFloat(style[`border${side}Width`]) || 0;
  const drawn = (style, side) =>
    width(style, side) >= 1 && style[`border${side}Style`] !== "none" && p.rgba(style[`border${side}Color`])[3] > 0.05;
  const boxes = [...document.querySelectorAll("div,section,article,aside,li,ul,ol,form,fieldset,figure,a,p")].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width >= 80 && r.height >= 32 && h.visible(el);
  });
  // A coloured side border as an accent: one thick, coloured edge on a box whose other edges are thin or absent.
  for (const el of boxes) {
    const style = getComputedStyle(el);
    for (const [side, others] of [
      ["Left", ["Top", "Right", "Bottom"]],
      ["Right", ["Top", "Left", "Bottom"]],
    ]) {
      if (width(style, side) < 2 || !drawn(style, side) || others.some((other) => width(style, other) >= width(style, side))) continue;
      const [r, g, b] = p.rgba(style[`border${side}Color`]);
      if (Math.max(r, g, b) - Math.min(r, g, b) >= 40 && !el.matches("blockquote,blockquote *"))
        add("warn", "a coloured side border as an accent (a fill, a weight or the words say it)", h.label(el));
    }
  }
  // The guide asks for no nested frames. Two deep is too common to count (a field in its
  // card); three is frames standing in for structure.
  const framed = boxes.filter((el) => {
    const style = getComputedStyle(el);
    // A panel, not a chip or a field: small bordered pieces are controls.
    const r = el.getBoundingClientRect();
    return (
      r.width >= 160 && r.height >= 80 && el.children.length > 0 && ["Top", "Right", "Bottom", "Left"].every((side) => drawn(style, side))
    );
  });
  const nested = framed.filter((el) => framed.filter((outer) => outer !== el && outer.contains(el)).length >= 2);
  const deepest = nested.filter((el) => !nested.some((inner) => inner !== el && el.contains(inner)));
  for (const el of deepest.slice(0, 5))
    add("warn", "a bordered box inside two more (space or one rule separates; one border groups)", h.label(el));
}
