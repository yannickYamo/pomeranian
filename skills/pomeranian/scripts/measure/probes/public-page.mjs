// Laws of the look, which a public page is held to most: typefaces the page serves, a
// chosen face rather than a system one, the generated violet gradient, and at most two
// accent hues on the controls. `outboundHosts` lists where links leave to, for --sample.
// All run inside the page and refer to nothing outside themselves.

export function faceLaws({ add, h, p, opts }) {
  const unquote = (name) => name.trim().replace(/^["']|["']$/g, "");
  const SYSTEM_FACE =
    /^(system-ui|-apple-system|blinkmacsystemfont|segoe ui|roboto|helvetica( neue)?|arial|sans-serif|serif|monospace|ui-sans-serif|ui-serif|ui-monospace|times( new roman)?|courier( new)?)$/i;
  const served = new Set([...document.fonts].filter((face) => face.status === "loaded").map((face) => unquote(face.family).toLowerCase()));
  const faces = new Map();
  for (const el of document.querySelectorAll("h1,h2,h3,h4,p,li,td,th,button,a,label,span,div,code,small,strong,em")) {
    const own = [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (!own || !h.visible(el) || p.srOnly(el)) continue;
    const first = unquote(getComputedStyle(el).fontFamily.split(",")[0]);
    if (!faces.has(first)) faces.set(first, h.label(el));
  }
  for (const [face, where] of faces) {
    if (!SYSTEM_FACE.test(face) && !served.has(face.toLowerCase()))
      add("warn", "typeface named but not served by the page (customers see a fallback)", `${face} on ${where}`);
  }
  // A mono for data (times, codes, tags) is a choice; a system face for the words is not.
  const system = [...faces].filter(([face]) => SYSTEM_FACE.test(face) && !/mono|courier/i.test(face));
  if (opts.publicPage && system.length)
    add(
      "warn",
      "public page set in a system face, not a chosen typeface",
      system.map(([face, where]) => `${face} on ${where}`).join(" | "),
    );
  add("info", "typefaces in use", [...faces.keys()].join(", ") || "none");
}

// The hue of a vivid colour, or null for a pale, dark, grey or faint one.
export function vividHue(p, colour) {
  const value = p.rgba(colour);
  const [R, G, B] = [value[0] / 255, value[1] / 255, value[2] / 255];
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return null; // grey has no hue, and no saturation to pass below
  const hue = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  const s = d / (1 - Math.abs(2 * l - 1));
  return value[3] >= 0.6 && s >= 0.45 && l >= 0.2 && l <= 0.85 ? (hue * 60 + 360) % 360 : null;
}

// The tell is the default violet wash on a button, a headline or a large ground; a small
// drawn shape in those colours is art, and is left to the eye.
export function gradientLaw({ add, h, p }) {
  const screenArea = innerWidth * innerHeight;
  for (const el of document.querySelectorAll("body *")) {
    const cs = getComputedStyle(el);
    const image = cs.backgroundImage;
    if (!image.includes("gradient(") || !h.visible(el)) continue;
    const r = el.getBoundingClientRect();
    const textFill = (cs.backgroundClip || cs.webkitBackgroundClip) === "text";
    if (!textFill && !el.matches("button,a,[role=button]") && r.width * r.height < screenArea * 0.25) continue;
    const colours = image.match(/(?:rgba?|hsla?|oklch|oklab|lch|lab|color)\([^()]*\)/g) || [];
    const hues = colours.map((colour) => vividHue(p, colour)).filter((hue) => hue !== null);
    const violet = hues.some((hue) => hue >= 250 && hue <= 300);
    const blueOrPink = hues.some((hue) => (hue >= 190 && hue < 250) || hue > 300 || hue < 15);
    if (violet && blueOrPink) add("warn", "the generated gradient: violet into blue or pink", h.label(el));
  }
}

export function accentLaw({ add, h, p, targets }) {
  const accents = new Map();
  for (const el of targets) {
    const cs = getComputedStyle(el);
    for (const colour of [cs.backgroundColor, el.matches("a") ? cs.color : null]) {
      const hue = colour ? vividHue(p, colour) : null;
      if (hue === null) continue;
      const bucket = Math.round(hue / 30) % 12;
      if (!accents.has(bucket)) accents.set(bucket, h.label(el));
    }
  }
  if (accents.size > 2)
    add("warn", "controls in more than two accent hues (one accent, plus danger)", [...accents.values()].slice(0, 4).join(" | "));
}

// The hosts the page's links leave to, and its mailto: and tel: addresses.
export function outboundHosts() {
  const outbound = [...document.querySelectorAll("a[href]")].flatMap((a) => {
    const href = a.getAttribute("href");
    if (/^(mailto|tel):/i.test(href)) return [href.split("?")[0]];
    try {
      const u = new URL(href, location.href);
      return /^https?:$/.test(u.protocol) && u.host !== location.host ? [u.host] : [];
    } catch {
      return [];
    }
  });
  return [...new Set(outbound)];
}
