// The scene's colours, derived from the tokens at runtime: the accent's hue sets a family of
// six pastels spread round the wheel, the ground decides light or dark. A brand that changes
// tokens.css changes the shapes with it. The mapping is pure (`paletteFrom`); only
// `readPalette` touches the page. No three.js here.

export type Palette = {
  dark: boolean;
  /** Six pastels; a shape's tone index wraps past the last. */
  tones: string[];
  /** The shadow's colour: the accent's hue, dark and greyed, never black. */
  shadow: string;
  /** Light bounced up from the room: warm and pale, so a shape's underside stays a colour, not grey. */
  bounce: string;
  /** The key light: a touch warm in a light room, a touch cool in a dark one. */
  key: string;
};

type Lch = [l: number, c: number, h: number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** sRGB bytes as OKLCH. */
export function toLch([r8, g8, b8]: [number, number, number]): Lch {
  const [r, g, b] = [r8, g8, b8].map((c) => toLinear(c / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function toLinearRgb([L, C, H]: Lch): number[] {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** An OKLCH colour as #rrggbb, its chroma lowered until it fits in sRGB so the hue holds. */
export function hex(L: number, C: number, H: number): string {
  let rgb = toLinearRgb([L, C, H]);
  for (let c = C; c > 0 && rgb.some((v) => v < -0.001 || v > 1.001); c -= 0.005) rgb = toLinearRgb([L, c, H]);
  return `#${rgb.map((v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** Six hues a sixth of the wheel apart would be a rainbow; these lean toward the accent and its neighbours. */
const TONE_HUES = [0, 50, -60, 110, 165, -120];

/**
 * The palette for an accent (its chroma and hue) on a ground of lightness `groundL`.
 * Pastel means light and only lightly coloured: lightness 0.84, chroma between 0.07 and
 * 0.11. Under a lit, tone-mapped scene anything paler washes to white and anything
 * stronger turns to candy.
 */
export function paletteFrom(accentChroma: number, accentHue: number, groundL: number): Palette {
  const dark = groundL < 0.5;
  const chroma = Math.min(0.11, Math.max(0.07, accentChroma * 0.65));
  const warm = (accentHue + 180) % 360;
  return {
    dark,
    tones: TONE_HUES.map((offset) => hex(dark ? 0.8 : 0.84, chroma, (accentHue + offset + 360) % 360)),
    shadow: hex(dark ? 0.06 : 0.38, 0.05, accentHue),
    bounce: hex(dark ? 0.45 : 0.93, 0.04, warm),
    key: hex(0.98, 0.02, dark ? accentHue : warm),
  };
}

/** A shape's colour: its tone looked up in the palette (the index wraps), or its own colour passed through. */
export function toneOf(tone: number | string, palette: Palette): string {
  if (typeof tone === "string") return tone;
  const n = palette.tones.length;
  return palette.tones[((Math.round(tone) % n) + n) % n];
}

/** A CSS colour (any syntax the browser knows) as sRGB bytes, read back from a one-pixel canvas. */
function bytes(css: string): [number, number, number] {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ctx) return [128, 128, 128];
  ctx.fillStyle = "#808080";
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export function readPalette(root: Element = document.documentElement): Palette {
  const style = getComputedStyle(root);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const [, accentC, hue] = toLch(bytes(read("--accent", "oklch(0.45 0.15 255)")));
  const [groundL] = toLch(bytes(read("--ground", "#fff")));
  return paletteFrom(accentC, hue, groundL);
}
