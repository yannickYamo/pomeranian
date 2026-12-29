#!/usr/bin/env node
// pomeranian: whether an effect the person asked for is on the part they named.
//
//   node effect-check.mjs <url> --effect dithering --part <css selector>
//                         [--project <folder>] [--width 1280] [--height 800] [--wait 1500]
//
// "This part done with a dithering effect" is delivered when that part, as the browser
// paints it, is dithered: a few inks laid in a fine pattern that alternates pixel by pixel.
// A smooth photograph, a flat two-tone shape or an empty box is not. The part is
// screenshotted alone and its pixels read; the crop and the reading are kept as the receipt
// result-check asks for (.pomeranian/effect-<name>.png and .json, in --project, else here). Exit 0 when the effect
// is there, 1 when it is not or the part is missing, 2 on a usage error.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { launch, loadPlaywright } from "./measure/browser.mjs";
import { isMain } from "./measure/main.mjs";
import { decodePng } from "./measure/pixels.mjs";
import { CHECKS, receiptOf, slug } from "./measure/effect-reading.mjs";

const USAGE =
  "usage: effect-check.mjs <url> --effect <name> --part <css selector> [--project <folder>] [--width 1280] [--height 800] [--wait 1500]";

export function parse(argv) {
  const o = { width: 1280, height: 800, wait: 1500, project: "." };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (!flag.startsWith("--")) {
      if (o.url) throw new Error(USAGE);
      o.url = flag;
      continue;
    }
    const value = argv[++i];
    if (value === undefined) throw new Error(`${flag} needs a value`);
    if (flag === "--effect") o.effect = value.toLowerCase();
    else if (flag === "--part") o.part = value;
    else if (flag === "--project") o.project = value;
    else if (["--width", "--height", "--wait"].includes(flag)) {
      const n = Number(value);
      if (!Number.isInteger(n) || n < 0) throw new Error(`${flag} is a whole number, not "${value}"`);
      o[flag.slice(2)] = n;
    } else throw new Error(`unknown flag ${flag}`);
  }
  if (!o.url || !o.effect || !o.part) throw new Error(USAGE);
  if (!CHECKS[o.effect])
    throw new Error(`${o.effect} is judged on the screenshot in the review; a pixel check exists for: ${Object.keys(CHECKS).join(", ")}`);
  return o;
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
    const page = await browser.newPage({ viewport: { width: o.width, height: o.height } });
    await page.goto(o.url, { waitUntil: "load" });
    await page.waitForTimeout(o.wait);
    const part = page.locator(o.part).first();
    const box = (await part.count()) ? await part.boundingBox() : null;
    let reading;
    let shot;
    if (!box || box.width < 1 || box.height < 1)
      reading = { pass: false, reasons: [`the part ${o.part} is not on the page or has no size`] };
    else {
      await part.scrollIntoViewIfNeeded();
      shot = await part.screenshot();
      reading = CHECKS[o.effect](decodePng(shot));
    }
    const receipt = { effect: o.effect, part: o.part, url: o.url, width: o.width, ...reading };
    mkdirSync(path.join(o.project, ".pomeranian"), { recursive: true });
    if (shot) writeFileSync(path.join(o.project, ".pomeranian", `effect-${slug(o.effect)}.png`), shot);
    writeFileSync(receiptOf(o.project, o.effect), `${JSON.stringify(receipt, null, 2)}\n`);
    if (reading.pass)
      console.log(
        `effect-check: ${o.effect} on ${o.part}: yes (${reading.inks} inks, ${reading.mixes} mixes across it, ${Math.round(reading.changing * 100)}% of neighbours change)`,
      );
    else console.log(`effect-check: ${o.effect} on ${o.part}: not there: ${reading.reasons.join("; ")}`);
    return reading.pass ? 0 : 1;
  } finally {
    await browser.close();
  }
}

if (isMain(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
