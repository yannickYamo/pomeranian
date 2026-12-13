#!/usr/bin/env node
// pomeranian: the handling a drawn set of pictures needs before it goes into a page.
//
//   node pictures.mjs split <sheet.png> <out dir> [--names orders,stock,…] [--size 512]
//   node pictures.mjs edge <picture> [--side left|right|top|bottom]
//   node pictures.mjs shrink <picture…> --out <dir> [--max 1600]
//
// A picture tool draws a set of icons best as one sheet, so they share a light and a line:
// `split` cuts the sheet into one square picture per object, in reading order, found by
// transparency or by the sheet's own background. A scene set beside a headline shows a seam
// unless the page behind it is the colour the picture really has at that edge, which is
// rarely the colour asked for: `edge` reads it, and says when the edge is not flat and
// must fade instead. A drawn picture weighs megabytes: `shrink` writes it at the size the
// page shows it. All three run in the browser the measure already uses, write WebP, and
// install nothing.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { launch, loadPlaywright } from "./measure/browser.mjs";
import { isMain } from "./measure/main.mjs";

const USAGE =
  "usage: pictures.mjs split <sheet> <out dir> [--names a,b] [--size 512] | edge <picture> [--side left] | shrink <picture…> --out <dir> [--max 1600]";
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

const dataUrl = (file) => {
  const type = MIME[path.extname(file).toLowerCase()];
  if (!type) throw new Error(`${file}: a PNG, JPEG or WebP picture is needed`);
  return `data:${type};base64,${readFileSync(file).toString("base64")}`;
};
const bytesOf = (url) => Buffer.from(url.split(",")[1], "base64");

// ---- in the page ---------------------------------------------------------------------------

/** The picture drawn on a canvas at `scale`; with its pixels. */
async function drawn(url, scale = 1) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(img.width * scale)), Math.max(1, Math.round(img.height * scale)));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return { img, canvas, ctx, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
}

/** The boxes of the separate objects on a sheet, in reading order, as fractions of the sheet. */
async function objectBoxes(url) {
  // Read small: an object is found by its mass, and a 200-cell grid joins its loose strokes.
  const GRID = 200;
  const { img } = await drawn(url);
  const { canvas, data } = await drawn(url, GRID / img.width);
  const [w, hgt] = [canvas.width, canvas.height];
  const corner = [data[0], data[1], data[2], data[3]];
  const clear = corner[3] < 16;
  const ink = (i) =>
    clear ? data[i + 3] > 24 : Math.abs(data[i] - corner[0]) + Math.abs(data[i + 1] - corner[1]) + Math.abs(data[i + 2] - corner[2]) > 48;
  const seen = new Uint8Array(w * hgt);
  const boxes = [];
  for (let start = 0; start < w * hgt; start++) {
    if (seen[start] || !ink(start * 4)) continue;
    const box = { x0: w, y0: hgt, x1: 0, y1: 0, mass: 0 };
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
      const at = stack.pop();
      const [x, y] = [at % w, Math.floor(at / w)];
      Object.assign(box, {
        x0: Math.min(box.x0, x),
        y0: Math.min(box.y0, y),
        x1: Math.max(box.x1, x),
        y1: Math.max(box.y1, y),
        mass: box.mass + 1,
      });
      // Two cells apart still joins: a shadow or a detached stroke belongs to its object.
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const [nx, ny] = [x + dx, y + dy];
          const next = ny * w + nx;
          if (nx < 0 || ny < 0 || nx >= w || ny >= hgt || seen[next] || !ink(next * 4)) continue;
          seen[next] = 1;
          stack.push(next);
        }
    }
    boxes.push(box);
  }
  // A speck is not an object.
  const most = Math.max(0, ...boxes.map((b) => b.mass));
  const kept = boxes.filter((b) => b.mass >= most * 0.04);
  const rowOf = (b) => Math.round(((b.y0 + b.y1) / 2 / hgt) * 4);
  kept.sort((a, b) => rowOf(a) - rowOf(b) || a.x0 - b.x0);
  return kept.map((b) => ({ x: b.x0 / w, y: b.y0 / hgt, w: (b.x1 - b.x0 + 1) / w, h: (b.y1 - b.y0 + 1) / hgt }));
}

/** One box of the sheet as a square WebP of `size` px, the object centred with a little room. */
async function cutOut([url, box, size]) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const [sw, sh] = [box.w * img.width, box.h * img.height];
  const fit = (size * 0.88) / Math.max(sw, sh);
  const canvas = new OffscreenCanvas(size, size);
  canvas
    .getContext("2d")
    .drawImage(img, box.x * img.width, box.y * img.height, sw, sh, (size - sw * fit) / 2, (size - sh * fit) / 2, sw * fit, sh * fit);
  const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.9 });
  return new Promise((resolve) => Object.assign(new FileReader(), { onload: (e) => resolve(e.target.result) }).readAsDataURL(blob));
}

/** The colour of a picture's edge strip and how far its pixels stray from it. */
async function edgeColour([url, side]) {
  const { canvas, data } = await drawn(url, 0.25);
  const [w, hgt] = [canvas.width, canvas.height];
  const strip = Math.max(2, Math.round((side === "top" || side === "bottom" ? hgt : w) * 0.04));
  const inStrip = { left: (x) => x < strip, right: (x) => x >= w - strip, top: (x, y) => y < strip, bottom: (x, y) => y >= hgt - strip }[
    side
  ];
  const sum = [0, 0, 0];
  const all = [];
  for (let y = 0; y < hgt; y++)
    for (let x = 0; x < w; x++) {
      if (!inStrip(x, y)) continue;
      const i = (y * w + x) * 4;
      all.push([data[i], data[i + 1], data[i + 2]]);
      for (let k = 0; k < 3; k++) sum[k] += data[i + k];
    }
  const mean = sum.map((v) => v / all.length);
  const stray = Math.sqrt(all.reduce((n, p) => n + p.reduce((m, v, k) => m + (v - mean[k]) ** 2, 0), 0) / all.length);
  return { hex: `#${mean.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`, stray };
}

/** A picture no wider or taller than `max`, as WebP. */
async function shrunk([url, max]) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = new OffscreenCanvas(Math.round(img.width * scale), Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.86 });
  const url2 = await new Promise((resolve) =>
    Object.assign(new FileReader(), { onload: (e) => resolve(e.target.result) }).readAsDataURL(blob),
  );
  return { url: url2, width: canvas.width, height: canvas.height };
}

// ---- the commands --------------------------------------------------------------------------

/** How the page behind a picture meets its edge: the colour when the edge is flat, a fade when it is not. */
export function seamAdvice({ hex, stray }, side) {
  // Past this spread the strip is a photograph, a sky or a gradient: no one colour matches it.
  if (stray <= 9) return `${hex} flat: set the page behind the picture to ${hex} and the seam is gone.`;
  const to = { left: "right", right: "left", top: "bottom", bottom: "top" }[side];
  return `${hex} not flat (a scene or a gradient at that edge): set the page to ${hex} and fade the edge into it: mask-image: linear-gradient(to ${to}, transparent, #000 18%);`;
}

/** Runs one of the page functions above with its argument; `drawn` is theirs to call by name. */
const inPage = (page, fn, arg) => page.evaluate(`(async (arg) => { ${drawn}; return (${fn})(arg); })(${JSON.stringify(arg)})`);

const flag = (argv, name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
const bare = (argv) => argv.filter((arg, i) => !arg.startsWith("--") && !argv[i - 1]?.startsWith("--"));

async function split(page, argv) {
  const [sheet, out] = bare(argv);
  if (!sheet || !out) throw new Error(USAGE);
  const url = dataUrl(sheet);
  const boxes = await inPage(page, objectBoxes, url);
  const names = (flag(argv, "--names", "") || "").split(",").filter(Boolean);
  mkdirSync(out, { recursive: true });
  for (const [i, box] of boxes.entries()) {
    const file = path.join(out, `${names[i] ?? `object-${i + 1}`}.webp`);
    writeFileSync(file, bytesOf(await inPage(page, cutOut, [url, box, Number(flag(argv, "--size", 512))])));
    console.log(file);
  }
  const want = names.length;
  if (want && want !== boxes.length)
    console.log(`Found ${boxes.length} object(s) for ${want} name(s): open each file; objects that touch are cut as one.`);
  return boxes.length ? 0 : 1;
}

async function edge(page, argv) {
  const [picture] = bare(argv);
  if (!picture) throw new Error(USAGE);
  const side = flag(argv, "--side", "left");
  if (!["left", "right", "top", "bottom"].includes(side)) throw new Error("--side takes left, right, top or bottom");
  console.log(seamAdvice(await inPage(page, edgeColour, [dataUrl(picture), side]), side));
  return 0;
}

async function shrink(page, argv) {
  const out = flag(argv, "--out");
  const files = bare(argv);
  if (!out || !files.length) throw new Error(USAGE);
  mkdirSync(out, { recursive: true });
  for (const file of files) {
    const made = await inPage(page, shrunk, [dataUrl(file), Number(flag(argv, "--max", 1600))]);
    const to = path.join(out, `${path.basename(file, path.extname(file))}.webp`);
    writeFileSync(to, bytesOf(made.url));
    console.log(
      `${to} ${made.width}×${made.height}, ${Math.round(bytesOf(made.url).length / 1024)} kB (was ${Math.round(readFileSync(file).length / 1024)} kB)`,
    );
  }
  return 0;
}

async function main([command, ...argv]) {
  const run = { split, edge, shrink }[command];
  if (!run) {
    console.error(USAGE);
    return 2;
  }
  const browser = await launch(loadPlaywright().chromium);
  try {
    return await run(await browser.newPage(), argv);
  } catch (error) {
    console.error(`pictures: ${error.message}`);
    return 2;
  } finally {
    await browser.close();
  }
}

if (isMain(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
