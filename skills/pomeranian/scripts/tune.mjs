#!/usr/bin/env node
// pomeranian: tune a picture's dials against its reference, on one sheet.
//
//   node tune.mjs <url> --dial <name>=<v1>,<v2>[,...] [--dial ...] --clip <x>,<y>,<w>,<h>
//                 [--ref <image> [--ref-clip <x>,<y>,<w>,<h>]] [--width 1280] [--height 800]
//                 [--wait 3000] [--out .pomeranian/tune.png]
//
// A picture made by a tool (a dither pass, a shader, a relit photo, a 3D scene) has dials:
// cell size, inks, light angle, contrast. Guessing them once is how a picture ends up
// noisy or flat. The page reads its dials from its address (?cell=3&inks=2); this opens
// the page once per combination, crops the same part at full size, and lays the crops
// out with the reference's crop first, each labelled with its dials, so one look picks
// the closest. Up to 12 combinations. Exit 0 with the sheet's path, 2 on a usage error.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { launch, loadPlaywright } from "./measure/browser.mjs";
import { isMain } from "./measure/main.mjs";

const USAGE =
  "usage: tune.mjs <url> --dial <name>=<v1>,<v2> [--dial ...] --clip x,y,w,h [--ref <image> [--ref-clip x,y,w,h]] [--width 1280] [--height 800] [--wait 3000] [--out <png>]";
const MAX = 12;

/** Every combination of the dials' values, in order. */
export function combinations(dials) {
  return dials.reduce((all, [name, values]) => all.flatMap((combo) => values.map((v) => ({ ...combo, [name]: v }))), [{}]);
}

const box = (text) => {
  const n = String(text ?? "")
    .split(",")
    .map(Number);
  return n.length === 4 && n.every((v) => Number.isFinite(v) && v >= 0) && n[2] > 0 && n[3] > 0 ? n : null;
};

export function parse(argv) {
  const o = { dials: [], width: 1280, height: 800, wait: 3000, out: path.join(".pomeranian", "tune.png") };
  for (let i = 0; i < argv.length; i++) {
    const [flag, value] = [argv[i], argv[i + 1]];
    if (!flag.startsWith("--")) {
      if (o.url) throw new Error(USAGE);
      o.url = flag;
      continue;
    }
    if (value === undefined) throw new Error(`${flag} needs a value`);
    i++;
    if (flag === "--dial") {
      const m = value.match(/^([\w-]+)=(.+)$/);
      if (!m) throw new Error(`--dial is name=v1,v2, not "${value}"`);
      o.dials.push([m[1], m[2].split(",")]);
    } else if (flag === "--clip" || flag === "--ref-clip") {
      const b = box(value);
      if (!b) throw new Error(`${flag} is x,y,w,h in px, not "${value}"`);
      o[flag === "--clip" ? "clip" : "refClip"] = b;
    } else if (["--width", "--height", "--wait"].includes(flag)) {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 0) throw new Error(`${flag} is a whole number, not "${value}"`);
      o[flag.slice(2)] = n;
    } else if (flag === "--ref") o.ref = value;
    else if (flag === "--out") o.out = value;
    else throw new Error(`unknown flag ${flag}`);
  }
  if (!o.url || !o.dials.length || !o.clip) throw new Error(USAGE);
  const count = combinations(o.dials).length;
  if (count > MAX) throw new Error(`${count} combinations; keep it to ${MAX} (fewer values per dial)`);
  return o;
}

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// The reference crop is cut by the browser: the image placed so the clip's corner sits
// at the cell's corner, the rest hidden.
function refCell(o) {
  if (!o.ref) return "";
  const type = /\.png$/i.test(o.ref) ? "png" : /\.webp$/i.test(o.ref) ? "webp" : "jpeg";
  const data = readFileSync(o.ref).toString("base64");
  const [x, y, w, h] = o.refClip ?? o.clip;
  return `<figure><div style="width:${w}px;height:${h}px;overflow:hidden"><img style="display:block;margin:-${y}px 0 0 -${x}px" src="data:image/${type};base64,${data}"></div><figcaption>reference</figcaption></figure>`;
}

async function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    return 0;
  }
  let o;
  try {
    o = parse(argv);
  } catch (error) {
    console.error(error.message);
    return 2;
  }
  const browser = await launch(loadPlaywright().chromium);
  try {
    const [x, y, w, h] = o.clip;
    const cells = [];
    for (const combo of combinations(o.dials)) {
      const url = new URL(o.url);
      for (const [k, v] of Object.entries(combo)) url.searchParams.set(k, v);
      const page = await browser.newPage({ viewport: { width: o.width, height: o.height } });
      await page.goto(url.href, { waitUntil: "load" });
      await page.waitForTimeout(o.wait);
      const shot = await page.screenshot({ clip: { x, y, width: w, height: h } });
      await page.close();
      const label = Object.entries(combo)
        .map(([k, v]) => `${k}=${v}`)
        .join(" ");
      cells.push(
        `<figure><img style="display:block" src="data:image/png;base64,${shot.toString("base64")}"><figcaption>${escape(label)}</figcaption></figure>`,
      );
    }
    const columns = Math.min(4, cells.length + (o.ref ? 1 : 0));
    const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111;color:#eee;font:13px/1.4 system-ui">
<p style="margin:8px 10px">${escape(o.url)} at ${o.width} px, clip ${o.clip.join(",")}</p>
<div style="display:grid;grid-template-columns:repeat(${columns},${w}px);gap:8px;padding:0 10px 10px">${refCell(o)}${cells.join("")}</div>
<style>figure{margin:0}figcaption{padding:4px 0}</style></body>`;
    const sheet = await browser.newPage({ viewport: { width: columns * (w + 8) + 20, height: 400 } });
    await sheet.setContent(html, { waitUntil: "load" });
    mkdirSync(path.dirname(o.out), { recursive: true });
    writeFileSync(o.out, await sheet.screenshot({ fullPage: true }));
    console.log(`tune: ${cells.length} combinations${o.ref ? " beside the reference" : ""} in ${o.out}`);
    return 0;
  } finally {
    await browser.close();
  }
}

if (isMain(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
