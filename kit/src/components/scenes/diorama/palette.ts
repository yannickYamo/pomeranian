// The scene's colours, derived from the tokens at runtime: the accent's hue sets a family of
// clay pastels, its complement warms the board, and the ground decides light or dark. A brand
// that changes tokens.css changes the workshop with it. No three.js here.

export type Palette = {
  dark: boolean;
  board: string;
  plinth: string;
  tile: string;
  belt: string;
  chevron: string;
  mouth: string;
  raw: string;
  band: string;
  leaf: string;
  /** One tone per station, in order; it repeats past five. */
  tones: string[];
  shadow: string;
};

type Lch = [number, number, number];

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

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function toLch([r8, g8, b8]: [number, number, number]): Lch {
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
function hex(L: number, C: number, H: number): string {
  let rgb = toLinearRgb([L, C, H]);
  for (let c = C; c > 0 && rgb.some((v) => v < -0.001 || v > 1.001); c -= 0.005) rgb = toLinearRgb([L, c, H]);
  return `#${rgb.map((v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0")).join("")}`;
}

const STATION_HUES = [0, 55, -65, 115, -125];

export function readPalette(root: Element = document.documentElement): Palette {
  const style = getComputedStyle(root);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  const [, accentC, hue] = toLch(bytes(read("--accent", "oklch(0.45 0.15 255)")));
  const [groundL] = toLch(bytes(read("--ground", "#fff")));
  const dark = groundL < 0.5;
  const warm = (hue + 180) % 360;
  // Pastels keep a little of the accent's strength, never all of it: clay, not candy.
  const chroma = Math.min(0.09, Math.max(0.05, accentC * 0.55));
  const lift = dark ? -0.04 : 0;
  return {
    dark,
    board: hex(0.9 + lift, 0.03, warm),
    plinth: hex(0.83 + lift, 0.04, warm),
    tile: hex(0.94 + lift, 0.022, warm),
    belt: hex(0.33, 0.055, hue + 25),
    chevron: hex(0.88, 0.03, warm),
    mouth: hex(0.26, 0.04, hue + 25),
    raw: hex(0.96, 0.015, warm),
    band: hex(0.68, chroma + 0.04, hue - 120),
    leaf: hex(0.74, chroma, 150),
    tones: STATION_HUES.map((offset) => hex(0.82 + lift, chroma, (hue + offset + 360) % 360)),
    shadow: hex(dark ? 0.08 : 0.3, 0.03, hue + 25),
  };
}
