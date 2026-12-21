import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { ditherReading, effectProblems, receiptOf } from "../measure/effect-reading.mjs";

// A picture of w×h from a function of (x, y) to [r, g, b].
const picture = (w, h, paint) => {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...paint(x, y), 255], (y * w + x) * 4);
  return { width: w, height: h, data };
};
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

test("a dither is told from a smooth picture, a flat shape, grain and an empty box by its pixels", () => {
  const ordered = ditherReading(
    picture(64, 48, (x, y) => (x / 64 > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? [240, 236, 228] : [30, 26, 22])),
  );
  assert.equal(ordered.pass, true, ordered.reasons.join("; "));
  assert.equal(ordered.inks, 2);
  const smooth = ditherReading(picture(64, 48, (x, y) => [x * 4, y * 5, 128]));
  assert.equal(smooth.pass, false);
  const flat = ditherReading(picture(64, 48, (x) => (x < 32 ? [20, 20, 20] : [240, 240, 240])));
  assert.equal(flat.pass, false);
  assert.match(flat.reasons.join(), /flat areas/);
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) % 40) - 20;
  const grain = ditherReading(
    picture(64, 48, (x) => {
      const v = (x < 32 ? 40 : 220) + noise();
      return [v, v, v];
    }),
  );
  assert.equal(grain.pass, false);
  // Close greys, 4 px cells and light grain are dithers still; stripes and a dot grid are patterns, not pictures.
  const ramp = (
    x,
    y,
    c = 1,
    [lo, hi] = [
      [30, 26, 22],
      [240, 236, 228],
    ],
  ) => (x / 96 > (bayer[(Math.floor(y / c) % 4) * 4 + (Math.floor(x / c) % 4)] + 0.5) / 16 ? hi : lo);
  assert.equal(
    ditherReading(
      picture(96, 64, (x, y) =>
        ramp(x, y, 1, [
          [30, 30, 30],
          [56, 56, 56],
        ]),
      ),
    ).pass,
    true,
  );
  const cells = ditherReading(picture(96, 64, (x, y) => ramp(x, y, 4)));
  assert.equal(cells.pass, true, cells.reasons.join("; "));
  // Compression shades a few pixels of each ink: still a dither. Grain on every pixel is not.
  let grit = 3;
  const next = () => (grit = (grit * 16807) % 2147483647);
  const shaded = ditherReading(picture(96, 64, (x, y) => ramp(x, y).map((v) => (next() % 5 === 0 ? v + (next() % 15) - 7 : v))));
  assert.equal(shaded.pass, true, shaded.reasons.join("; "));
  const grainy = ditherReading(picture(96, 64, (x, y) => ramp(x, y).map((v) => v + (next() % 37) - 18)));
  assert.equal(grainy.pass, false);
  const stripes = ditherReading(picture(96, 64, (x) => (x % 2 ? [0, 0, 0] : [255, 255, 255])));
  assert.match(stripes.reasons.join(), /runs one way/);
  const dots = ditherReading(picture(96, 64, (x, y) => (x % 4 === 0 && y % 4 === 0 ? [0, 0, 0] : [255, 255, 255])));
  assert.match(dots.reasons.join(), /one mix of inks/);
  const empty = ditherReading(picture(64, 48, () => [255, 255, 255]));
  assert.match(empty.reasons.join(), /one ink/);
});

test("an effect the person asked for is shown on its part, by a passing receipt beside the result", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "effect-"));
  const result = path.join(dir, ".pomeranian", "result.json");
  mkdirSync(path.dirname(result), { recursive: true });
  const routing = { asked: ["dithering", "glassmorphism"] };
  assert.match(effectProblems(routing, result).join(), /asked for dithering and nothing shows it/);
  writeFileSync(receiptOf(dir, "dithering"), JSON.stringify({ part: "#hero", pass: false, reasons: ["flat areas"] }));
  assert.match(effectProblems(routing, result).join(), /its check on #hero failed: flat areas/);
  writeFileSync(receiptOf(dir, "dithering"), JSON.stringify({ part: "#hero", pass: true, reasons: [] }));
  assert.deepEqual(effectProblems(routing, result), []);
  // An effect with no pixel check is judged in the review, and one only the brief names is not the person's ask.
  assert.deepEqual(effectProblems({ asked: ["glassmorphism"] }, result), []);
  assert.deepEqual(effectProblems(null, result), []);
  // A result kept outside .pomeranian is read against its own folder's receipts.
  assert.deepEqual(effectProblems(routing, path.join(dir, "result.json")), []);
});
