// The page as a visitor scrolls it: pinned scenes, parallax and 3D move while the page
// scrolls, so a picture can cross the words at a point no settled state shows. The sweep
// scrolls with real wheel input, half a screen at a time, and at each stop finds text with
// a picture (an image, a canvas, a video, a drawing) in front of it. The picture is then
// hidden for one screenshot: if the text's box changes, the picture is painted over the
// words. It also reads when the largest paint landed, since a heavy scene can hold it: at a
// phone width, on a fresh load slowed to a mid-range phone on a slow mobile network, the
// throttling a lab speed test applies, since a fast machine hides a slow page.

import { contrastOnPixels, decodePng, pictureWithoutInk } from "./pixels.mjs";
import { push } from "./report.mjs";
import { judgeFrames, pointerFrames, startFrames, stopFrames, takeFrames } from "./frames.mjs";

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
            if (entries.length) {
              const entry = entries[entries.length - 1];
              last = entry.startTime;
              const el = entry.element;
              window.__pomeranianLargest = el
                ? `${el.tagName.toLowerCase()} "${(el.textContent || entry.url || "").trim().slice(0, 40)}"`
                : "";
            }
          }).observe({ type: "largest-contentful-paint", buffered: true });
        } catch {
          resolve(null);
        }
        setTimeout(() => resolve(last), 300);
      }),
  );
}

// A mid-range phone on slow 4G, as lab speed tests throttle it: 4x slower CPU, 562.5 ms
// round trips, about 1.4 Mbit/s down and 0.7 up.
const SLOW_PHONE = { cpu: 4, latency: 562.5, down: (1474.56 * 1024) / 8, up: (675 * 1024) / 8 };

/** The largest paint of a fresh load of `url` at this phone viewport, throttled to SLOW_PHONE. */
async function slowPhonePaint(page, options) {
  const context = await page
    .context()
    .browser()
    .newContext({ viewport: page.viewportSize(), isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    if (options.har) await context.routeFromHAR(options.har, { notFound: "fallback" });
    const fresh = await context.newPage();
    // What the load cost: the bytes, and whether big text files came uncompressed (a local
    // server rarely compresses, so its time reads slower than a real host's).
    const load = { bytes: 0, plain: 0 };
    fresh.on("response", async (response) => {
      const size = Number(response.headers()["content-length"]) || 0;
      load.bytes += size;
      if (
        size > 50000 &&
        /javascript|css|html|json|svg/.test(response.headers()["content-type"] ?? "") &&
        !response.headers()["content-encoding"]
      )
        load.plain += size;
    });
    const cdp = await context.newCDPSession(fresh);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: SLOW_PHONE.latency,
      downloadThroughput: SLOW_PHONE.down,
      uploadThroughput: SLOW_PHONE.up,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: SLOW_PHONE.cpu });
    await fresh.goto(options.url, { waitUntil: "load", timeout: options.timeoutMs });
    // Content fetched after load paints later: wait for the network to go quiet, up to 20 s.
    await fresh.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
    const at = await largestPaint(fresh);
    if (at === null) return null;
    const what = await fresh.evaluate(() => window.__pomeranianLargest ?? "");
    const mb = (n) => (n < 1e5 ? `${Math.round(n / 1e3)} kB` : `${(n / 1e6).toFixed(1)} MB`);
    return {
      at,
      about: [what, `${mb(load.bytes)} loaded`, load.plain && `${mb(load.plain)} of it uncompressed`].filter(Boolean).join(", "),
    };
  } catch {
    return null;
  } finally {
    await context.close();
  }
}

/** When the largest paint landed: at a phone width, on a fresh load slowed to SLOW_PHONE. */
async function paintTiming(page, loaded, { limits, ...options }, phone) {
  const read = phone ? await slowPhonePaint(page, options) : await largestPaint(page);
  if (read === null) return;
  const lcp = phone ? read.at : read;
  const on = phone ? " on a slow phone" : "";
  const seconds = `${(lcp / 1000).toFixed(1)} s${phone && read.about ? `: ${read.about}` : ""}`;
  if (lcp > limits.paintFailMs) push(loaded.fail, `the largest paint landed late (over 4 s)${on}`, `${seconds}`);
  else if (lcp > limits.paintWarnMs) push(loaded.warn, `the largest paint landed after 2.5 s${on}`, `${seconds}`);
  else loaded.info[`largest paint${on}`] = [`${seconds}`];
}

// The longest one scroll sweep may take at one width: about twice what a long page needs.
const SWEEP_MS = 150000;

/**
 * True once a sweep has run past SWEEP_MS, with the warning written. A page that paints this
 * slowly (a picture drawn every frame, most often) is the finding: the sweep says so and ends,
 * so one stuck page never costs a run its minutes.
 */
function outOfTime(loaded, began, stop, stops) {
  const spent = Date.now() - began;
  if (spent <= SWEEP_MS) return false;
  push(
    loaded.warn,
    "the scroll check ran out of time: the page paints slowly, look for a canvas or animation drawing off screen",
    `${stop} of ${stops} stops in ${Math.round(spent / 1000)} s, ${(spent / 1000 / stop).toFixed(1)} s a stop (about 1.5 s is usual)`,
  );
  return true;
}

const MOST_STOPS = 60;
/** The stops a page of `height` takes at half a viewport each, and the px left unread past the last one. */
export function sweepStops(height, viewportHeight) {
  const needed = Math.ceil(height / (viewportHeight / 2));
  const stops = Math.min(MOST_STOPS, needed);
  return { stops, unread: Math.max(0, Math.round(height - (stops * viewportHeight) / 2 - viewportHeight)) };
}

/** The stops to make; a page too long to read to its end says so in the page-as-loaded state. */
function reach(loaded, height, viewportHeight) {
  const { stops, unread } = sweepStops(height, viewportHeight);
  if (unread) {
    push(
      loaded.warn,
      "the scroll check did not reach the end of the page",
      `the last ${unread} px of ${height} px were not read: measure that part at its own address or state`,
    );
  }
  return stops;
}

/**
 * Scrolls the page from the top to the end and records, in the page-as-loaded state, text a
 * picture is painted over at any stop, and a late largest paint.
 */
export async function scrollSweep(page, loaded, options) {
  const viewport = page.viewportSize();
  await paintTiming(page, loaded, options, viewport.width < 600);
  await page.evaluate(() => window.scrollTo(0, 0));
  if (viewport.width >= 600) await pointerFrames(page, loaded);
  const seen = new Set();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const stops = reach(loaded, height, viewport.height);
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  const began = Date.now();
  for (let stop = 0; stop <= stops; stop++) {
    if (outOfTime(loaded, began, stop, stops)) break;
    if (stop) {
      await startFrames(page);
      for (let k = 0; k < 4; k++) {
        await page.mouse.wheel(0, viewport.height / 8);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(450);
      await stopFrames(page);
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
  judgeFrames(loaded, await takeFrames(page), "while scrolling");
  await page.evaluate(() => window.scrollTo(0, 0));
}
