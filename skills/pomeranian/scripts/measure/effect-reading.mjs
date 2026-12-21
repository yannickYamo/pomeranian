// The pixel readings behind effect-check.mjs, and what result-check asks of an effect the
// person asked for by name.

import { readFileSync } from "node:fs";
import path from "node:path";
import { projectOf } from "./evidence.mjs";

const NEAR = 12; // a colour this close to an ink's (per channel) is that ink, shaded by compression or grain
const far = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

/** The part's colours gathered into inks: each exact colour to the first ink within NEAR of it, most used first. */
function inksOf(data, total) {
  const exact = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const e = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    exact.set(e, (exact.get(e) ?? 0) + 1);
  }
  const seeds = [];
  const counts = [];
  const of = new Map();
  for (const [e, n] of [...exact].sort((x, y) => y[1] - x[1])) {
    const c = [e >> 16, (e >> 8) & 255, e & 255];
    let k = seeds.findIndex((seed) => far(seed, c) <= NEAR);
    if (k < 0 && seeds.length < 64) k = seeds.push(c) - 1;
    if (k >= 0) counts[k] = (counts[k] ?? 0) + n;
    of.set(e, k);
  }
  // An ink is on at least 2% of the part; the rest is colour between the inks.
  const main = new Set(counts.map((n, k) => (n / total >= 0.02 ? k : -1)).filter((k) => k >= 0));
  // A dither repeats its inks' own colours (compression shades only a few pixels); grain
  // spreads every ink over many shades.
  const repeated =
    [...exact.values()]
      .sort((a, b) => b - a)
      .slice(0, 8)
      .reduce((a, b) => a + b, 0) / total;
  return { seeds, of, main, repeated, top: counts.indexOf(Math.max(...counts)) };
}

/**
 * A dither read from pixels. A dither lays a few inks, distinct tones, pixel against pixel
 * in a pattern that runs both ways, and its mix changes across the part to draw the
 * picture's tones. So the part is read for: its inks (each on 2% or more, a colour within 12
 * of an ink counted as it, so compression and light grain keep it); the share in colours
 * between them (smooth tones, anti-aliased text, a photograph); how often neighbours change
 * ink, across and down; how many of those changes are between inks of distinct tones
 * (grain's changes are by a little, its few sharp ones at the picture's edges);
 * and how many different mixes its blocks hold (a repeated dot or stripe holds one).
 * @param {{width: number, height: number, data: Uint8Array}} image
 */
export function ditherReading(image) {
  const { width, height, data } = image;
  const total = width * height;
  const { seeds, of, main, top, repeated } = inksOf(data, total);
  const label = new Int16Array(total);
  for (let p = 0, i = 0; p < total; p++, i += 4) {
    const k = of.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    label[p] = main.has(k) ? k : -1;
  }
  let between = 0;
  for (const k of label) if (k < 0) between++;
  const cell = cellOf(label, width, height);
  const reading = patternOf(cellGrid(label, width, height, cell), seeds, top, total, between);
  if (main.size >= 2 && repeated < 0.3) {
    reading.reasons.push(`its eight most used exact colours cover ${Math.round(repeated * 100)}%: grain or noise, not inks repeated`);
    reading.pass = false;
  }
  return { ...reading, repeated: Math.round(repeated * 100) / 100, cell };
}

/** The size of the pattern's cells: the largest, up to 8 px, whose squares are each one ink. */
function cellOf(label, width, height) {
  for (let c = 8; c > 1; c--) {
    let cells = 0;
    let even = 0;
    for (let by = 0; by + c <= height; by += c)
      for (let bx = 0; bx + c <= width; bx += c) {
        cells++;
        const k = label[by * width + bx];
        let same = true;
        for (let y = by; y < by + c && same; y++) for (let x = bx; x < bx + c; x++) if (label[y * width + x] !== k) same = false;
        if (same) even++;
      }
    if (cells >= 100 && even / cells >= 0.95) return c;
  }
  return 1;
}

/** The pattern one cell to a pixel: a 4 px dither reads as a 1 px one. */
function cellGrid(label, width, height, cell) {
  const w = Math.floor(width / cell);
  const h = Math.floor(height / cell);
  const grid = new Int16Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) grid[y * w + x] = label[y * cell * width + x * cell];
  return { label: grid, width: w, height: h };
}

/** The reading of the pattern on its grid of cells; `between` and `total` are counted on the pixels. */
function patternOf({ label, width, height }, seeds, top, total, between) {
  const main = new Set([...label].filter((k) => k >= 0));
  let across = 0;
  let down = 0;
  let distance = 0; // changes between inks 24 or more apart
  const meet = (a, b) => {
    if (a === b) return 0;
    if (a >= 0 && b >= 0 && far(seeds[a], seeds[b]) >= 24) distance++;
    return 1;
  };
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (x + 1 < width) across += meet(label[p], label[p + 1]);
      if (y + 1 < height) down += meet(label[p], label[p + width]);
    }
  const pairsAcross = (width - 1) * height || 1;
  const pairsDown = width * (height - 1) || 1;
  const changing = (across + down) / (pairsAcross + pairsDown);
  const [rateAcross, rateDown] = [across / pairsAcross, down / pairsDown];
  const apart = across + down ? distance / (across + down) : 0; // the share of changes between distinct tones
  // The mix of the most used ink in each block, in tenths: a picture's tones give several.
  const side = Math.max(4, Math.min(16, Math.floor(Math.min(width, height) / 6)));
  const mixes = new Set();
  for (let by = 0; by + side <= height; by += side)
    for (let bx = 0; bx + side <= width; bx += side) {
      let n = 0;
      for (let y = by; y < by + side; y++) for (let x = bx; x < bx + side; x++) if (label[y * width + x] === top) n++;
      const share = n / (side * side);
      if (share > 0.05 && share < 0.95) mixes.add(Math.floor(share * 10));
    }
  const pct = (v) => `${Math.round(v * 100)}%`;
  const reasons = [];
  if (total < 400) reasons.push(`the part has ${total} px: too small to read`);
  if (main.size < 2) reasons.push("one ink: the part is flat or empty");
  if (between / total > 0.05)
    reasons.push(
      `${pct(between / total)} of it is in colours between its inks: smooth tones, anti-aliased text or a photograph, not a few inks`,
    );
  if (changing < 0.08) reasons.push(`${pct(changing)} of neighbouring pixels change ink: flat areas, not a dither pattern`);
  else if (Math.min(rateAcross, rateDown) < 0.3 * Math.max(rateAcross, rateDown))
    reasons.push("its pattern runs one way: stripes or lines, not a dither");
  if (main.size >= 2 && apart < 0.25) reasons.push("neighbouring pixels differ by a little: grain or noise, not inks of distinct tones");
  if (main.size >= 2 && mixes.size < 3) reasons.push("one mix of inks across the part: a repeated pattern, not a dithered picture");
  return {
    inks: main.size,
    between: Math.round((between / total) * 100) / 100,
    changing: Math.round(changing * 100) / 100,
    mixes: mixes.size,
    pass: reasons.length === 0,
    reasons,
  };
}

// The effects a pixel reading can confirm; any other is judged on the screenshot in the review.
export const CHECKS = { dithering: ditherReading };

export const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
/** Where the receipt of an effect's check is kept: the project's .pomeranian folder. */
export const receiptOf = (dir, effect) => path.join(dir, ".pomeranian", `effect-${slug(effect)}.json`);

/**
 * The asked effects a pixel reading confirms, with no passing receipt beside the result:
 * the person named it, so the record shows it was on the part they named.
 */
export function effectProblems(routing, resultFile) {
  if (!routing) return [];
  const dir = projectOf(resultFile);
  return routing.asked
    .filter((name) => CHECKS[name])
    .flatMap((name) => {
      let receipt;
      try {
        receipt = JSON.parse(readFileSync(receiptOf(dir, name), "utf8"));
      } catch {
        return [
          `the person asked for ${name} and nothing shows it on its part: run node scripts/effect-check.mjs <url> --effect ${name} --part <selector>`,
        ];
      }
      return receipt.pass ? [] : [`the person asked for ${name} and its check on ${receipt.part} failed: ${receipt.reasons.join("; ")}`];
    });
}
