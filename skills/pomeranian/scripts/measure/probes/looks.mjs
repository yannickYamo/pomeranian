// How each action looks, so the walk can say when one action looks two ways (one action,
// one look): a "Save" filled on one screen and outlined on the next is a product drifting,
// screen by screen. A control is read at rest only: one under the pointer, focused or held
// is left out, and its pressed, selected, current or open state is part of its name, so a
// selected tab is not a second look. Runs inside the page as a law; `c.out.looks` is taken
// out of the result by the measure.
export function controlLooks({ h, out }) {
  const STATES = ["aria-pressed", "aria-selected", "aria-current", "aria-expanded", "aria-checked"];
  const looks = [];
  for (const el of document.querySelectorAll('button, [role="button"], a[href], input[type="submit"], input[type="button"]')) {
    if (looks.length >= 200) break;
    if (el.disabled || !h.visible(el) || el.matches(":hover, :focus-visible, :active")) continue;
    const label = h.accessibleText(el).replace(/\s+/g, " ").trim().toLowerCase();
    if (!label || label.length > 40) continue;
    const cs = getComputedStyle(el);
    // A link without a ground or a border is text, not a button; its look is the text's.
    const ground = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent";
    const border = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none";
    if (el.tagName === "A" && !ground && !border) continue;
    const state = STATES.map((name) => el.getAttribute(name) ?? "").join("|");
    const height = Math.round(el.getBoundingClientRect().height / 4) * 4;
    const look = [
      ground ? `filled ${cs.backgroundColor}` : "no fill",
      border ? `${cs.borderTopWidth} ${cs.borderTopColor} border` : "no border",
      `${cs.color} ${cs.fontSize} ${cs.fontWeight}`,
      `radius ${cs.borderTopLeftRadius}`,
      `${height} px high`,
    ].join("; ");
    looks.push({ key: `${label}|${state}`, label, look });
  }
  out.looks = looks;
}
