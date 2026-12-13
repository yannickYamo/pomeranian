// Motion as a reviewer can see it. A model judges pictures, and a screenshot catches one
// instant: an overshoot, a jitter or a two-frame flash falls between them. --film records
// the screen while one thing moves (a press, or one screen of scrolling) and lays the
// frames out on one contact sheet, a frame every 1000/fps ms, each marked with its time,
// so any model reads the whole movement in one picture. Frames are kept at half size:
// timing needs where things are, not how crisp they look.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { crossPointer } from "./frames.mjs";
import { push } from "./report.mjs";

const COLUMNS = 6;
const MAX_CELLS = 24;

/** The frame shown at each sample time: the last one painted at or before it. */
export function sample(frames, fps, ms) {
  const step = 1000 / fps;
  const picked = [];
  for (let t = 0; t <= ms && picked.length < MAX_CELLS; t += step) {
    const frame = [...frames].reverse().find((f) => f.at <= t) ?? frames[0];
    if (frame) picked.push({ t: Math.round(t), data: frame.data });
  }
  return picked;
}

/** What to set moving: "scroll" scrolls one screen, "pointer" crosses the screen and back; anything else is pressed as a selector. */
async function setMoving(page, what) {
  if (what === "pointer") {
    await crossPointer(page);
    return true;
  }
  if (what === "scroll") {
    const { width, height } = page.viewportSize();
    await page.mouse.move(width / 2, height / 2);
    for (let k = 0; k < 8; k++) {
      await page.mouse.wheel(0, height / 8);
      await page.waitForTimeout(30);
    }
    return true;
  }
  const target = page.locator(what).first();
  if (!(await target.count())) return false;
  await target.click({ timeout: 3000 });
  return true;
}

// The sheet is laid out by the browser itself: the frames as images in a grid, then one
// screenshot of it. No image library is needed.
async function sheet(page, cells, title) {
  const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111;color:#eee;font:12px/1.4 system-ui">
<p style="margin:8px 10px">${title}</p>
<div style="display:grid;grid-template-columns:repeat(${COLUMNS},1fr);gap:4px;padding:0 10px 10px">
${cells.map((c) => `<figure style="margin:0"><img style="width:100%;display:block" src="data:image/jpeg;base64,${c.data}"><figcaption>+${c.t} ms</figcaption></figure>`).join("\n")}
</div></body>`;
  const browser = page.context().browser();
  const context = await browser.newContext({ viewport: { width: 1400, height: 400 } });
  try {
    const sheetPage = await context.newPage();
    await sheetPage.setContent(html, { waitUntil: "load" });
    return await sheetPage.screenshot({ fullPage: true });
  } finally {
    await context.close();
  }
}

/** Films one movement at this width and writes its contact sheet; the path goes in the report. */
export async function film(page, loaded, options, width) {
  const { what, fps, ms } = options.film;
  const cdp = await page.context().newCDPSession(page);
  // The screen as it was before the movement starts is frame zero.
  const frames = [];
  let start = 0;
  let before = null;
  cdp.on("Page.screencastFrame", async ({ data, sessionId, metadata }) => {
    const at = metadata.timestamp * 1000;
    if (start && at >= start) frames.push({ at: at - start, data });
    else before = data;
    await cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  const { width: w, height: h } = page.viewportSize();
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 60, maxWidth: Math.round(w / 2), maxHeight: Math.round(h / 2) });
  await page.waitForTimeout(150);
  start = (await cdp.send("Runtime.evaluate", { expression: "performance.timeOrigin + performance.now()", returnByValue: true })).result
    .value;
  const moved = await setMoving(page, what).catch(() => false);
  await page.waitForTimeout(ms);
  await cdp.send("Page.stopScreencast").catch(() => {});
  await cdp.detach().catch(() => {});
  if (!moved) return push(loaded.fail, "film: nothing to set moving", what);
  // A still screen paints nothing new: the frame before holds across the sheet.
  const cells = sample(before ? [{ at: 0, data: before }, ...frames] : frames, fps, ms);
  if (!cells.length) return push(loaded.warn, "film: no frame was painted while it moved", what);
  // A film whose frames are all one picture shows nothing moving: it is no proof of motion.
  if (new Set(cells.map((cell) => cell.data)).size === 1) return push(loaded.fail, "film: every frame is the same, so nothing moved", what);
  const label = String(what).replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
  const png = await sheet(page, cells, `${label} at ${width} px: a frame every ${Math.round(1000 / fps)} ms`);
  const dir = options.shots ?? path.join(".pomeranian", "film");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `film-${width}.png`);
  writeFileSync(file, png);
  loaded.info["film (read it frame by frame: overshoot, jitter, a flash, what moves first)"] = [
    `${file}: ${cells.length} frames over ${cells.at(-1).t} ms, ${frames.length} painted`,
  ];
}
