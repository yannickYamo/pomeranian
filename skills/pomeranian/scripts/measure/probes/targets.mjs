// Laws of what a person presses: every control named, big enough, not overlapping
// another, phone fields that do not zoom, how many choices and loud buttons the first
// screen shows, and touch-action. Each runs inside the page with the law context `c`
// (see laws.mjs) and refers to nothing outside itself.

// A checkbox or radio is pressed on its label too.
export function hitArea({ h }, el) {
  const own = el.getBoundingClientRect();
  if (!el.matches("input[type=checkbox],input[type=radio]")) return own;
  const lab = el.closest("label") || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`));
  if (!lab || !h.visible(lab)) return own;
  const other = lab.getBoundingClientRect();
  return h.box(
    Math.min(own.left, other.left),
    Math.min(own.top, other.top),
    Math.max(own.right, other.right),
    Math.max(own.bottom, other.bottom),
  );
}

export function accessibleName(el) {
  return (
    (el.getAttribute("aria-label") || "").trim() ||
    el.getAttribute("aria-labelledby") ||
    el.textContent.trim() ||
    el.getAttribute("title") ||
    el.getAttribute("alt") ||
    el.getAttribute("placeholder") ||
    el.querySelector?.('img[alt]:not([alt=""]),svg title,[aria-label]:not([aria-label=""])') ||
    el.labels?.length ||
    (el.matches("input[type=submit],input[type=button]") && el.value)
  );
}

export function targetLaws(c) {
  const { add, h, p, opts } = c;
  const phone = opts.phone;
  c.targets = [...document.querySelectorAll(h.TARGETS)].filter((el) => h.visible(el) && !el.disabled && !p.srOnly(el));
  c.areas = [];
  const inlineInText = (el) =>
    el.matches("a") &&
    getComputedStyle(el).display.startsWith("inline") &&
    [...(el.parentElement?.childNodes ?? [])].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
  let between24and44 = 0;
  for (const el of c.targets) {
    if (!accessibleName(el)) add("fail", "control has no accessible name", h.label(el));
    // A shape in a drawing is hit on its outline, which its box does not describe.
    if (!el.matches(h.CONTROL) || el.ownerSVGElement) continue;
    const r = hitArea(c, el);
    // A link that wraps is pressed on its lines, not on the box around them. A checkbox
    // is compared by its own box: its label may hold a link of its own.
    const inline = getComputedStyle(el).display === "inline";
    const boxes = inline ? [...el.getClientRects()] : [el.getBoundingClientRect()];
    c.areas.push([el, boxes.map((box) => p.clipped(el, box)).filter((box) => box.width > 0 && box.height > 0)]);
    if (!inlineInText(el)) {
      if (r.width < 23.5 || r.height < 23.5) {
        add("fail", "target under 24x24 px", `${h.label(el)} is ${Math.round(r.width)}x${Math.round(r.height)}`);
      } else if (phone && (r.width < 43.5 || r.height < 43.5)) between24and44++;
    }
    const typed = el.matches("input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select");
    if (phone && typed && parseFloat(getComputedStyle(el).fontSize) < 16)
      add("warn", "input text under 16 px zooms the page on iOS", h.label(el));
  }
  if (phone && between24and44) add("info", "targets between 24 and 44 px on the phone width", String(between24and44));
}

export function overlapLaw({ add, h, p, areas }) {
  const compared = areas.slice(0, 400);
  if (areas.length > compared.length) add("info", "controls not compared for overlap (over 400)", String(areas.length - compared.length));
  for (let i = 0; i < compared.length; i++) {
    for (let j = i + 1; j < compared.length; j++) {
      const [a, boxesA] = compared[i];
      const [b, boxesB] = compared[j];
      if (a.contains(b) || b.contains(a)) continue;
      const crossing = p.crossOf(boxesA, boxesB, 2);
      if (!crossing) continue;
      const { x, y, w, h: tall, ra, rb } = crossing;
      // Whichever is in front where they cross. It is not competing for the press when it
      // rides on a filled bar the other is scrolled under, or when it sits wholly inside
      // the other on purpose (a clear button in a field, a favourite on a card).
      const [front, behind] = p.frontOf(a, b, x, y);
      if (!front) continue;
      const [rf, rbehind] = front === a ? [ra, rb] : [rb, ra];
      if (p.filledUpTo(front.parentElement, behind, x, y) || p.inside(rf, rbehind)) continue;
      add("fail", "two hit areas overlap", `${h.label(a)} and ${h.label(b)} by ${Math.round(w)}x${Math.round(tall)}`);
    }
  }
}

// Choices and emphasis on the first screen.
export function firstScreenLaws({ add, h, p, targets }) {
  const firstScreen = targets.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.top < innerHeight && r.bottom > 0;
  });
  add("info", "choices on the first screen (Hick)", String(firstScreen.length));
  const loud = firstScreen.filter((el) => {
    if (!el.matches("button,a,[role=button],input[type=submit]") || h.behindModal(el)) return false;
    const fill = p.rgba(getComputedStyle(el).backgroundColor);
    if (fill[3] < 0.6) return false;
    const saturated = Math.max(fill[0], fill[1], fill[2]) - Math.min(fill[0], fill[1], fill[2]) > 60;
    const behind = el.parentElement && p.ground(el.parentElement);
    return saturated || (behind && p.contrast(fill, behind) > 10);
  });
  if (loud.length <= 1) return add("info", "loud buttons on the first screen", String(loud.length));
  const fills = new Set(loud.map((el) => getComputedStyle(el).backgroundColor));
  const names = loud.slice(0, 4).map(h.label).join(" | ");
  add(
    "warn",
    "more than one loud button on the first screen (Von Restorff: one primary)",
    `${loud.length} filled buttons in ${fills.size} fill(s): ${names}`,
  );
}

// Every browser drops the tap delay once the viewport meta is set, which is failed above
// when missing, so touch-action only stops a quick second tap from zooming: a count.
export function touchLaw({ add, h, opts, targets }) {
  if (!opts.phone) return;
  const zoomable = targets.filter((el) => el.matches(h.CONTROL) && getComputedStyle(el).touchAction === "auto").length;
  if (zoomable) add("info", "controls without touch-action: manipulation (a quick second tap may zoom)", String(zoomable));
}

// Buttons that change the page in place: without steps, what they open is never measured.
export function untriedControls(h) {
  const shown = (el) => el.getClientRects().length && h.shown(el, false);
  return [...document.querySelectorAll("button, [role=button], summary, [aria-expanded], input[type=submit]")].filter(shown).length;
}

// On a phone, a site's navigation hidden away with nothing to open it: the visitor cannot
// get anywhere. A nav counts as there when one of its links is on screen, or when a
// control can open it: one in the nav or the page's header, one that names the nav in
// aria-controls, or one named as a menu. Another nav outside the footer with a link on
// screen (a phone's tab bar standing in for the desktop links) is a way around too.
export function phoneNavLaw({ add, h, opts }) {
  if (!opts.phone) return;
  const onScreen = (el) => {
    if (!h.visible(el)) return false;
    const r = el.getBoundingClientRect();
    return r.right > 0 && r.left < innerWidth;
  };
  const navs = [...document.querySelectorAll("nav, [role=navigation]")].filter(
    (nav) => !nav.parentElement?.closest("nav, [role=navigation]"),
  );
  const linksOf = (nav) => [...nav.querySelectorAll("a[href]")];
  if (navs.some((nav) => !nav.closest("footer, [role=contentinfo]") && linksOf(nav).some(onScreen))) return;
  const openers = [...document.querySelectorAll("button, [role=button], summary, [aria-expanded], [aria-controls]")].filter(onScreen);
  for (const nav of navs) {
    const links = linksOf(nav);
    if (links.length < 2 || links.some(onScreen)) continue;
    const header = nav.closest("header, [role=banner]");
    const ids = [nav, ...nav.querySelectorAll("[id]"), ...(nav.parentElement ? [nav.parentElement] : [])]
      .map((el) => el.id)
      .filter(Boolean);
    const opens = openers.some(
      (el) =>
        nav.contains(el) ||
        header?.contains(el) ||
        (el.getAttribute("aria-controls") || "").split(/\s+/).some((id) => ids.includes(id)) ||
        /menu|navigation|\bnav\b/i.test(String(accessibleName(el))),
    );
    if (!opens)
      add(
        "fail",
        "the navigation is gone on the phone, with no menu to open it",
        nav.getAttribute("aria-label") ||
          links
            .slice(0, 3)
            .map((a) => a.textContent.trim())
            .join(", "),
      );
  }
}
