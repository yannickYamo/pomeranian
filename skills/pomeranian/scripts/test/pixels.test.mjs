// Text on a picture: the PNG a browser writes is read back exactly, and a line is judged
// against the pixels under it at its weakest tenth.
import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateSync } from "node:zlib";
import { contrastOnPixels, decodePng, drawingContrast, emptyBand } from "../measure/pixels.mjs";

/** A PNG of `rows` (arrays of [r, g, b(, a)]), each row written with `filters[y]`. */
function png(rows, { alpha = true, filters = [] } = {}) {
  const step = alpha ? 4 : 3;
  const width = rows[0].length;
  const raw = [];
  const prior = new Array(width * step).fill(0);
  rows.forEach((row, y) => {
    const bytes = row.flatMap((px) => px.slice(0, step));
    const filter = filters[y] ?? 0;
    raw.push(filter);
    bytes.forEach((value, x) => {
      const left = x >= step ? bytes[x - step] : 0;
      const up = y > 0 ? prior[x] : 0;
      const corner = x >= step && y > 0 ? prior[x - step] : 0;
      const guess = left + up - corner;
      const paeth = [left, up, corner][
        [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)].reduce((best, d, i, all) => (d < all[best] ? i : best), 0)
      ];
      const predicted = [0, left, up, (left + up) >> 1, paeth][filter];
      raw.push((value - predicted + 256) & 255);
    });
    prior.splice(0, prior.length, ...bytes);
  });
  const chunk = (name, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length);
    head.write(name, 4, "latin1");
    return Buffer.concat([head, body, Buffer.alloc(4)]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(rows.length, 4);
  header.set([8, alpha ? 6 : 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.from(raw))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const ROWS = [
  [
    [10, 20, 30, 255],
    [200, 100, 50, 255],
    [0, 0, 0, 128],
  ],
  [
    [255, 255, 255, 255],
    [12, 250, 7, 255],
    [90, 91, 92, 255],
  ],
  [
    [1, 2, 3, 255],
    [4, 5, 6, 255],
    [7, 8, 9, 255],
  ],
  [
    [128, 64, 32, 255],
    [32, 64, 128, 255],
    [250, 5, 125, 255],
  ],
  [
    [60, 60, 60, 255],
    [61, 61, 61, 255],
    [62, 62, 62, 255],
  ],
];

test("every PNG row filter is read back to the same pixels, with and without alpha", () => {
  for (const alpha of [true, false]) {
    const image = decodePng(png(ROWS, { alpha, filters: [0, 1, 2, 3, 4] }));
    assert.equal(image.width, 3);
    assert.equal(image.height, 5);
    const expected = ROWS.flat().flatMap(([r, g, b, a]) => [r, g, b, alpha ? a : 255]);
    assert.deepEqual([...image.data], expected);
  }
});

test("a file that is not a PNG, or one a browser would not write, is refused by name", () => {
  assert.throws(() => decodePng(Buffer.from("not a picture at all")), /not a PNG/);
  const grey = png(ROWS);
  grey[8 + 8 + 9] = 0;
  assert.throws(() => decodePng(grey), /colour type 0/);
});

const plain = (width, height, [r, g, b]) => ({
  width,
  height,
  data: new Uint8Array(width * height * 4).map((_, i) => [r, g, b, 255][i % 4]),
});

test("white on black is 21:1 and white on white is 1:1", () => {
  assert.equal(contrastOnPixels(plain(4, 4, [0, 0, 0]), [[0, 0, 4, 4]], [255, 255, 255, 1]), 21);
  assert.equal(contrastOnPixels(plain(4, 4, [255, 255, 255]), [[0, 0, 4, 4]], [255, 255, 255, 1]), 1);
});

test("a few bright pixels behind a line do not decide it; a bright patch does", () => {
  const image = plain(10, 10, [0, 0, 0]);
  const light = (x, y) => image.data.set([255, 255, 255, 255], (y * 10 + x) * 4);
  for (let x = 0; x < 5; x++) light(x, 0); // 5 of 100: stars
  assert.ok(contrastOnPixels(image, [[0, 0, 10, 10]], [255, 255, 255, 1]) > 20);
  for (let y = 1; y < 3; y++) for (let x = 0; x < 10; x++) light(x, y); // 25 of 100: a patch
  assert.equal(contrastOnPixels(image, [[0, 0, 10, 10]], [255, 255, 255, 1]), 1);
});

test("only the pixels under the lines count, cut to the picture", () => {
  const image = plain(10, 2, [0, 0, 0]);
  for (let x = 5; x < 10; x++) for (let y = 0; y < 2; y++) image.data.set([255, 255, 255, 255], (y * 10 + x) * 4);
  assert.equal(contrastOnPixels(image, [[0, 0, 5, 2]], [255, 255, 255, 1]), 21);
  assert.equal(contrastOnPixels(image, [[-4, -4, 5, 2]], [255, 255, 255, 1]), 21);
  assert.equal(contrastOnPixels(image, [[20, 20, 30, 30]], [255, 255, 255, 1]), null);
});

test("ink with alpha is laid over each pixel before it is judged", () => {
  const half = contrastOnPixels(plain(2, 2, [0, 0, 0]), [[0, 0, 2, 2]], [255, 255, 255, 0.5]);
  assert.ok(half > 4 && half < 6, String(half));
});

// A 100 by 100 white drawing with one line of `ink` across it, `thick` pixels deep.
function lineDrawing(ink, thick = 1) {
  const data = new Uint8Array(100 * 100 * 4).fill(255);
  for (let y = 50; y < 50 + thick; y++) for (let x = 0; x < 100; x++) data.set(ink, (y * 100 + x) * 4);
  return { width: 100, height: 100, data };
}

test("one thin line in ink that reads is enough for a drawing; a pale one is not", () => {
  assert.ok(drawingContrast(lineDrawing([29, 78, 216]), [0, 0, 100, 100]) >= 3);
  assert.ok(drawingContrast(lineDrawing([233, 233, 233], 20), [0, 0, 100, 100]) < 3);
});

test("a drawing is judged inside its own box, against its commonest colour", () => {
  const drawing = lineDrawing([0, 0, 0]);
  assert.ok(drawingContrast(drawing, [0, 0, 100, 40]) < 3, "the line is outside this box");
  assert.equal(drawingContrast(drawing, [200, 200, 300, 300]), null);
});

test("the tallest run of one-colour rows is the empty band; a row with anything on it ends a run", () => {
  const width = 16;
  const row = (colour, mark) => Array.from({ length: width }, (_, x) => (x === mark ? [0, 0, 0, 255] : colour));
  const white = [255, 255, 255, 255];
  const grey = [240, 240, 240, 255];
  // Two bare rows, a row of text, five bare rows that shade from white to grey, a rule.
  const rows = [
    row(white),
    row(white),
    row(white, 8),
    row(white),
    row(white),
    row(grey),
    row(grey),
    row(grey),
    row([0, 0, 0, 255], 4).map(() => [0, 0, 0, 255]),
  ];
  const image = { width, height: rows.length, data: Uint8Array.from(rows.flat(2)) };
  // A rule is one colour from edge to edge too, so the run reaches the last row.
  assert.deepEqual(emptyBand(image), { top: 3, rows: 6 });
  assert.deepEqual(emptyBand({ width, height: 1, data: Uint8Array.from(row(white, 8).flat()) }), { top: 0, rows: 0 });
});
