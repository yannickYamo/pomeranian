// How each action looks, so the walk can say when one action looks two ways (one action,
// one look): a "Save" filled on one screen and outlined on the next is a product drifting,
// screen by screen. A control is read at rest only: one under the pointer, focused or held
// is left out, and its pressed, selected, current or open state is part of its name, so a
// selected tab is not a second look. Runs inside the page as a law; `c.out.looks` is taken
// out of the result by the measure.
export function controlLooks({ h, out }) {
  const STATES = ["aria-pressed", "aria-selected", "aria-current", "aria-expanded", "aria-checked"];
  // A coloured fill marks the main action and a grey one a quiet action: a theme may change
  // the hue, never that.
  const tone = (colour) => {
    const n = (colour.match(/-?[\d.]+/g) ?? []).map(Number);
    let chroma = 0;
    if (colour.startsWith("oklch") || colour.startsWith("lch")) chroma = colour.startsWith("lch") ? n[1] / 150 : n[1] / 0.4;
    else if (colour.startsWith("oklab") || colour.startsWith("lab"))
      chroma = Math.hypot(n[1], n[2]) / (colour.startsWith("lab") ? 150 : 0.4);
    else if (n.length >= 3) chroma = (Math.max(n[0], n[1], n[2]) - Math.min(n[0], n[1], n[2])) / 255;
    return chroma > 0.12 ? "coloured" : "neutral";
  };
  const looks = [];
  for (const el of document.querySelectorAll('button, [role="button"], a[href], input[type="submit"], input[type="button"]')) {
    if (looks.length >= 200) break;
    if (el.disabled || el.getAttribute("aria-disabled") === "true" || !h.visible(el) || el.matches(":hover, :focus-visible, :active"))
      continue;
    const label = h.accessibleText(el).replace(/\s+/g, " ").trim().toLowerCase();
    if (!label || label.length > 40) continue;
    const cs = getComputedStyle(el);
    // A link without a ground or a border is text, not a button; its look is the text's.
    const ground = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent";
    const border = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none";
    if (el.tagName === "A" && !ground && !border) continue;
    const state = STATES.map((name) => el.getAttribute(name) ?? "").join("|");
    // The kind of control, not its colours or size: a theme or a denser region may tint or
    // shrink a button and it is still the same button.
    const radius = parseFloat(cs.borderTopLeftRadius) || 0;
    const corners = radius >= el.getBoundingClientRect().height / 2 ? "pill" : radius >= 4 ? "rounded corners" : "square corners";
    const look = [ground ? `filled, ${tone(cs.backgroundColor)}` : "no fill", border ? "a border" : "no border", corners].join("; ");
    looks.push({ key: `${label}|${state}`, label, look });
  }
  out.looks = looks;
}

// A box drawn like a field that cannot be typed in: a read-only field that still invites
// typing (it has a placeholder), a field another element covers, or a text cursor on
// something that is not editable. On a first screen this is a broken promise.
export function fakeInput({ h, add }) {
  // A field kept off screen for a custom control (aria-hidden, no tab stop, a pixel wide or
  // transparent) is not offered to anyone, and a full-screen layer over it is a dialog.
  const offered = (el) => {
    const box = el.getBoundingClientRect();
    return (
      el.getAttribute("aria-hidden") !== "true" &&
      el.tabIndex >= 0 &&
      box.width >= 8 &&
      box.height >= 8 &&
      getComputedStyle(el).opacity !== "0" &&
      !el.closest("[inert]")
    );
  };
  const layer = (el) => {
    for (let at = el; at && at !== document.body; at = at.parentElement)
      if (["fixed", "sticky"].includes(getComputedStyle(at).position)) return true;
    return false;
  };
  const FIELD =
    "input:not([type]), input[type=text], input[type=search], input[type=email], input[type=url], input[type=number], input[type=tel], textarea";
  for (const el of document.querySelectorAll(FIELD)) {
    if (!h.visible(el) || !offered(el)) continue;
    const box = el.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0) continue;
    if (el.readOnly && el.placeholder)
      add("warn", "a field invites typing and cannot be typed in", `${h.label(el)} is read-only with a placeholder`);
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    if (hit && hit !== el && !el.contains(hit) && !hit.contains(el) && !hit.closest("label") && !layer(hit))
      add("warn", "a field invites typing and cannot be typed in", `${h.label(el)} is covered by ${h.label(hit)}`);
  }
  for (const el of document.querySelectorAll("body *")) {
    const EDITABLE = "input:not([type=hidden]), select, textarea";
    if (
      getComputedStyle(el).cursor !== "text" ||
      el.isContentEditable ||
      el.matches(EDITABLE) ||
      el.querySelector(EDITABLE) ||
      el.shadowRoot
    )
      continue;
    if (el.closest(EDITABLE) || !h.visible(el)) continue;
    add("warn", "a field invites typing and cannot be typed in", `${h.label(el)} shows a text cursor and is not editable`);
    break;
  }
}
