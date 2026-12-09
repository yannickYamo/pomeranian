// Frames while something moves. A still and a film show what is drawn; neither shows that
// the page could not keep up. While the sweep scrolls and while the pointer crosses the
// first screen, every gap between two painted frames is kept; screenshots happen with the
// counting off, so their stall never counts. A gap over 50 ms is three frames or more
// dropped. A headless browser is slower than a device, and draws WebGL in software: a
// warning here is a reason to try the page on one, never a fail.

import { push } from "./report.mjs";

const LONG_MS = 50;

/** Counts frame gaps from now until stopFrames. */
export const startFrames = (page) =>
  page.evaluate(() => {
    const f = (window.__pmFrames ??= { on: false, last: 0, gaps: [] });
    if (!f.loop) {
      f.loop = true;
      const tick = (t) => {
        if (f.on && f.last) f.gaps.push(t - f.last);
        f.last = t;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    f.on = true;
    f.last = 0;
  });

export const stopFrames = (page) =>
  page.evaluate(() => {
    if (window.__pmFrames) window.__pmFrames.on = false;
  });

/** The gaps counted so far, cleared. */
export const takeFrames = (page) =>
  page.evaluate(() => {
    const f = window.__pmFrames;
    const gaps = f?.gaps ?? [];
    if (f) f.gaps = [];
    return gaps;
  });

/** One line of what the frames were, and a warning when many came late. */
export function judgeFrames(loaded, gaps, while_) {
  if (gaps.length < 20) return;
  const long = gaps.filter((g) => g > LONG_MS);
  const share = long.length / gaps.length;
  const line = `${gaps.length} frames, ${Math.round(share * 100)}% over ${LONG_MS} ms, the longest ${Math.round(Math.max(...gaps))} ms`;
  if (long.length >= 10 && share > 0.1)
    push(loaded.warn, `frames dropped ${while_} (headless is slower than a device, WebGL most: try it on one)`, line);
  else loaded.info[`frames ${while_}`] = [line];
}

/** Moves the pointer across the middle of the screen and back, as a visitor's hand would. */
export async function crossPointer(page, steps = 24) {
  const { width, height } = page.viewportSize();
  for (let k = 0; k <= steps * 2; k++) {
    const t = k <= steps ? k / steps : 2 - k / steps;
    await page.mouse.move(width * (0.2 + 0.6 * t), height * (0.4 + 0.2 * Math.sin(t * Math.PI)));
    await page.waitForTimeout(30);
  }
}

/** The frames while the pointer crosses the first screen. */
export async function pointerFrames(page, loaded) {
  await startFrames(page);
  await crossPointer(page);
  await stopFrames(page);
  judgeFrames(loaded, await takeFrames(page), "while the pointer moves");
}
