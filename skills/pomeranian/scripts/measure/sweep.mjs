// The page as a visitor scrolls it: pinned scenes, parallax and 3D move while the page
// scrolls, so a picture can cross the words at a point no settled state shows. The sweep
// scrolls with real wheel input, half a screen at a time, and at each stop finds text with
// a picture (an image, a canvas, a video, a drawing) in front of it. The picture is then
// hidden for one screenshot: if the text's box changes, the picture is painted over the
// words. It also reads when the largest paint landed, since a heavy scene can hold it.

import { contrastOnPixels, decodePng, pictureWithoutInk } from "./pixels.mjs";
import { push } from "./report.mjs";

// In the page: text on screen with a picture in front of it at its first line.
function coveredText(max) {
  const PICTURE = "img,canvas,video,svg,picture";
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let node = walker.nextNode(); node && found.length < max; node = walker.nextNode()) {
    if (node.textContent.trim().length < 3) continue;
    const el = node.parentElement;
    if (!el || el.closest(PICTURE) || el.closest("[aria-hidden=true]")) continue;
    range.selectNodeContents(node);
    const line = range.getClientRects()[0];
    if (!line || line.width < 8 || line.height < 6) continue;
    if (line.bottom <= 0 || line.top >= innerHeight || line.right <= 0 || line.left >= innerWidth) continue;
    const y = line.top + line.height / 2;
    for (const x of [line.left + line.width * 0.25, line.left + line.width * 0.5, line.left + line.width * 0.75]) {
      if (x < 0 || x >= innerWidth || y < 0 || y >= innerHeight) continue;
      const top = document.elementFromPoint(x, y);
      const picture = top?.closest(PICTURE);
      if (!picture || picture.contains(el) || el.contains(picture)) continue;
      const id = `pm-cover-${found.length}`;
      picture.setAttribute("data-pm-cover", id);
      const words = node.textContent.trim().replace(/\s+/g, " ").slice(0, 40);
      found.push({
        id,
        words,
        tag: el.tagName.toLowerCase(),
        cover: picture.tagName.toLowerCase(),
        box: { x: line.left, y: line.top, width: line.width, height: line.height },
      });
      break;
    }
  }
  return found;
}

// In the page: text on screen with a moving picture (a canvas or a video) behind it. Each is
// marked for one screenshot without its ink, so the pixels under its lines are judged.
function textOverMotion(max) {
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const rgba = (c) => (c.match(/[\d.]+/g) ?? []).map(Number);
  for (let node = walker.nextNode(); node && found.length < max; node = walker.nextNode()) {
    if (node.textContent.trim().length < 3) continue;
    const el = node.parentElement;
    if (!el || el.closest("canvas,video,svg,[aria-hidden=true]")) continue;
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight);
    if (!rects.length) continue;
    const r = rects[0];
    const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!stack.includes(el) && !stack.some((x) => el.contains(x))) continue;
    const behind = stack.slice(stack.findIndex((x) => x === el || el.contains(x)) + 1);
    const at = behind.findIndex((x) => /^(CANVAS|VIDEO)$/.test(x.tagName) && !x.contains(el));
    if (at < 0) continue;
    // A solid ground between the words and the picture (a button, a card) is what they read on.
    const solid = (x) => {
      const c = getComputedStyle(x);
      const bg = rgba(c.backgroundColor);
      return (bg.length >= 3 && (bg.length < 4 || bg[3] >= 0.9)) || c.backgroundImage !== "none";
    };
    if ([el, ...behind.slice(0, at)].some(solid)) continue;
    // Words fading in or out are leaving the screen, not there to be read.
    let opacity = 1;
    for (let x = el; x && x.nodeType === 1; x = x.parentElement) opacity *= parseFloat(getComputedStyle(x).opacity);
    if (opacity < 0.6) continue;
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize);
    const needed = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700) ? 3 : 4.5;
    const ink = rgba(cs.color);
    el.setAttribute("data-pomeranian-ink", "");
    const words = node.textContent.trim().replace(/\s+/g, " ").slice(0, 40);
    found.push({
      words,
      tag: el.tagName.toLowerCase(),
      ink: [ink[0], ink[1], ink[2], ink[3] ?? 1],
      needed,
      lines: rects.map((q) => [Math.round(q.left), Math.round(q.top), Math.round(q.right), Math.round(q.bottom)]),
    });
  }
  return found;
}

// How much of a box changes between two screenshots of it.
function changed(a, b) {
  const one = decodePng(a);
  const two = decodePng(b);
  let differ = 0;
  const pixels = Math.min(one.data.length, two.data.length) / 4;
  for (let i = 0; i < pixels * 4; i += 4) {
    const d =
      Math.abs(one.data[i] - two.data[i]) + Math.abs(one.data[i + 1] - two.data[i + 1]) + Math.abs(one.data[i + 2] - two.data[i + 2]);
    if (d > 60) differ++;
  }
  return pixels ? differ / pixels : 0;
}

async function largestPaint(page) {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        let last = null;
        try {
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            if (entries.length) last = entries[entries.length - 1].startTime;
          }).observe({ type: "largest-contentful-paint", buffered: true });
        } catch {
          resolve(null);
        }
        setTimeout(() => resolve(last), 300);
      }),
  );
}

/**
 * Scrolls the page from the top to the end and records, in the page-as-loaded state, text a
 * picture is painted over at any stop, and a late largest paint.
 */
export async function scrollSweep(page, loaded, limits) {
  const lcp = await largestPaint(page);
  if (lcp !== null) {
    const seconds = (lcp / 1000).toFixed(1);
    if (lcp > limits.paintFailMs) push(loaded.fail, "the largest paint landed late (over 4 s)", `${seconds} s`);
    else if (lcp > limits.paintWarnMs) push(loaded.warn, "the largest paint landed after 2.5 s", `${seconds} s`);
    else loaded.info["largest paint"] = [`${seconds} s`];
  }
  const viewport = page.viewportSize();
  await page.evaluate(() => window.scrollTo(0, 0));
  const seen = new Set();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const stops = Math.min(60, Math.ceil(height / (viewport.height / 2)));
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  for (let stop = 0; stop <= stops; stop++) {
    if (stop) {
      for (let k = 0; k < 4; k++) {
        await page.mouse.wheel(0, viewport.height / 8);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(450);
    }
    const found = await page.evaluate(coveredText, 12);
    for (const f of found) {
      const key = `${f.words}|${f.cover}`;
      if (seen.has(key)) continue;
      const clip = {
        x: Math.max(0, f.box.x),
        y: Math.max(0, f.box.y),
        width: Math.min(f.box.width, viewport.width - Math.max(0, f.box.x)),
        height: Math.min(f.box.height, viewport.height - Math.max(0, f.box.y)),
      };
      if (clip.width < 4 || clip.height < 4) continue;
      const shown = await page.screenshot({ clip, animations: "disabled" });
      await page.evaluate((id) => {
        const el = document.querySelector(`[data-pm-cover="${id}"]`);
        if (el) el.style.setProperty("visibility", "hidden", "important");
      }, f.id);
      const hidden = await page.screenshot({ clip, animations: "disabled" });
      await page.evaluate((id) => {
        const el = document.querySelector(`[data-pm-cover="${id}"]`);
        if (el) el.style.removeProperty("visibility");
      }, f.id);
      if (changed(shown, hidden) > 0.15) {
        seen.add(key);
        const at = await page.evaluate(() => Math.round(scrollY));
        push(
          loaded.fail,
          "a picture is painted over text while scrolling",
          `${f.tag} "${f.words}" under a picture (${f.cover}), at ${at} px down`,
        );
      }
    }
    await page.evaluate(() => document.querySelectorAll("[data-pm-cover]").forEach((el) => el.removeAttribute("data-pm-cover")));
    const moving = await page.evaluate(textOverMotion, 16);
    if (moving.length) {
      const image = decodePng(await pictureWithoutInk(page));
      for (const t of moving) {
        const key = `motion|${t.words}`;
        if (seen.has(key)) continue;
        const ratio = contrastOnPixels(image, t.lines, t.ink);
        if (ratio !== null && ratio + 0.005 < t.needed) {
          seen.add(key);
          const at = await page.evaluate(() => Math.round(scrollY));
          push(
            loaded.fail,
            "text over a moving picture under WCAG AA while scrolling",
            `${t.tag} "${t.words}" is ${ratio.toFixed(2)}:1 at ${at} px down, needs ${t.needed}:1`,
          );
        }
      }
      await page.evaluate(() =>
        document.querySelectorAll("[data-pomeranian-ink]").forEach((el) => el.removeAttribute("data-pomeranian-ink")),
      );
    }
    const end = await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2);
    if (end) break;
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}
