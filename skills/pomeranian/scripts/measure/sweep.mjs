// The page as a visitor scrolls it: pinned scenes, parallax and 3D move while the page
// scrolls, so a picture can cross the words at a point no settled state shows. The sweep
// scrolls with real wheel input, half a screen at a time, and at each stop finds text with
// a picture (an image, a canvas, a video, a drawing) in front of it. The picture is then
// hidden for one screenshot: if the text's box changes, the picture is painted over the
// words. At each stop it also finds words of the page running through the words of a bar
// that stays put and has no ground of its own, and a band of bare ground filling most of
// the screen. Every page taller than a screen and a half is swept for these three.
//
// Asked for by name (--sweep, --page), it also reads when the largest paint landed, since a
// heavy scene can hold it: at a phone width, on a fresh load slowed to a mid-range phone on
// a slow mobile network, the throttling a lab speed test applies, since a fast machine
// hides a slow page. And it times the frames while the page scrolls.

import { contrastOnPixels, decodePng, emptyBand, pictureWithoutInk } from "./pixels.mjs";
import { push } from "./report.mjs";
import { judgeFrames, pointerFrames, startFrames, stopFrames, takeFrames } from "./frames.mjs";

// In the page: text on screen with a picture in front of it at its first line. Everything
// is hit-tested for this read: a picture that lets the pointer through (most drawn scenes
// do) still covers the words under it.
function coveredText(max) {
  const PICTURE = "img,canvas,video,svg,picture";
  const found = [];
  const hitAll = document.createElement("style");
  hitAll.textContent = "*, *::before, *::after { pointer-events: auto !important; }";
  document.head.append(hitAll);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  // The picture painted above the text's own element at a point, or null.
  const above = (el, x, y) => {
    const stack = document.elementsFromPoint(x, y);
    const own = stack.findIndex((s) => el.contains(s));
    // Text that is not hit at all (clipped, or scrolled out of its pane) is judged by the topmost element alone.
    for (const s of stack.slice(0, own < 0 ? 1 : own)) {
      const picture = s.closest(PICTURE);
      if (picture && !picture.contains(el) && !el.contains(picture)) return picture;
    }
    return null;
  };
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
      const picture = above(el, x, y);
      if (!picture) continue;
      // One picture can cover several lines: it keeps the first name it was given.
      const id = picture.getAttribute("data-pm-cover") ?? `pm-cover-${found.length}`;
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
  hitAll.remove();
  return found;
}

// In the page: words of the page running through the words of a bar that stays put (a
// header that is fixed or stuck) and has no ground of its own, so the two are read as one
// tangle. A bar with a fill, a picture or a blur behind its words is fine: the page passes
// under it. A pinned scene is not a bar: only what is under a third of the screen tall is.
// When nothing crosses yet, the answer is how far to scroll to bring the next line there.
function textUnderBar(max) {
  const found = [];
  const alpha = (colour) => {
    const parts = (colour.match(/[\d.]+/g) ?? []).map(Number);
    return parts.length > 3 ? parts[3] : parts.length ? 1 : 0;
  };
  const stays = (el) => ["fixed", "sticky"].includes(getComputedStyle(el).position);
  const bars = [...document.body.querySelectorAll("*")].filter((el) => {
    if (!stays(el) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const box = el.getBoundingClientRect();
    return box.top <= 8 && box.bottom > 0 && box.height < innerHeight / 3 && box.height > 0;
  });
  const grounded = (from, bar) => {
    for (let el = from; el; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (alpha(cs.backgroundColor) > 0.5 || cs.backgroundImage !== "none" || (cs.backdropFilter ?? "none") !== "none") return true;
      if (el === bar) return false;
    }
    return false;
  };
  const range = document.createRange();
  const lines = (root, keep) => {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement;
      if (node.textContent.trim().length < 3 || !el || !keep(el)) continue;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      range.selectNodeContents(node);
      for (const box of range.getClientRects()) if (box.width >= 8 && box.height >= 6) out.push({ el, box, words: node.textContent });
    }
    return out;
  };
  const hitAll = document.createElement("style");
  hitAll.textContent = "*, *::before, *::after { pointer-events: auto !important; }";
  document.head.append(hitAll);
  const say = (text) => text.trim().replace(/\s+/g, " ").slice(0, 40);
  for (const bar of bars.filter((el) => !bars.some((other) => other !== el && other.contains(el)))) {
    const edge = bar.getBoundingClientRect();
    const own = lines(bar, () => true).filter((line) => !grounded(line.el, bar));
    if (!own.length) continue;
    const under = lines(document.body, (el) => !bars.some((other) => other.contains(el))).filter(
      ({ box }) => box.bottom > edge.top && box.top < edge.bottom,
    );
    // The next line of the page that will pass through the bar's words: how far to scroll to see it there.
    const next = under.length
      ? null
      : lines(document.body, (el) => !bars.some((other) => other.contains(el)))
          .filter(({ box }) => box.top >= edge.bottom && box.top < innerHeight)
          .find(({ box }) => own.some((a) => Math.min(a.box.right, box.right) - Math.max(a.box.left, box.left) >= 4));
    if (next) found.push({ scroll: Math.round(next.box.top - own[0].box.top) });
    for (const a of own) {
      const hit = under.find(({ el, box }) => {
        const wide = Math.min(a.box.right, box.right) - Math.max(a.box.left, box.left);
        const tall = Math.min(a.box.bottom, box.bottom) - Math.max(a.box.top, box.top);
        if (wide < 4 || tall < Math.min(a.box.height, box.height) / 3) return false;
        // Both are painted at the point where they cross: neither is clipped away there.
        const x = Math.max(a.box.left, box.left) + wide / 2;
        const y = Math.max(a.box.top, box.top) + tall / 2;
        const stack = document.elementsFromPoint(x, y);
        return stack.some((s) => el.contains(s)) && stack.some((s) => a.el.contains(s));
      });
      if (!hit) continue;
      // One finding a bar: its other words cross the same line.
      if (found.length < max) found.push({ bar: say(a.words), words: say(hit.words), tag: hit.el.tagName.toLowerCase() });
      break;
    }
  }
  hitAll.remove();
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

// A band of bare ground this much of the screen or more is reported.
const EMPTY_PART = 0.6;
const MOST_BANDS = 3;

/** One stop's text with a picture painted over it, proved by a screenshot with the picture hidden. */
async function coveredAt(page, loaded, seen, viewport) {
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
}

// How many times one sweep scrolls a line of the page up to a bar to see whether they cross.
const MOST_BAR_TRIES = 3;

/**
 * One stop's words of the page that run through the words of a bar with no ground. A stop
 * rarely lands with a line exactly under the bar, so the next line below it is scrolled
 * there and looked at, then the page is put back.
 */
async function underBarAt(page, loaded, seen) {
  if (seen.has("bar")) return;
  let found = await page.evaluate(textUnderBar, 4);
  const tries = [...seen].filter((key) => key.startsWith("bar-try|")).length;
  const scroll = found.find((f) => f.scroll)?.scroll;
  if (scroll && tries < MOST_BAR_TRIES) {
    seen.add(`bar-try|${tries}`);
    await page.evaluate((by) => window.scrollBy(0, by), scroll);
    await page.waitForTimeout(250);
    found = await page.evaluate(textUnderBar, 4);
    await report(found);
    await page.evaluate((by) => window.scrollBy(0, -by), scroll);
    await page.waitForTimeout(150);
    return;
  }
  await report(found);

  async function report(list) {
    const f = list.find((item) => item.bar);
    if (!f) return;
    seen.add("bar");
    const at = await page.evaluate(() => Math.round(scrollY));
    push(
      loaded.fail,
      "text scrolls through the words of a bar that stays put (give the bar a ground once the page scrolls)",
      `${f.tag} "${f.words}" through "${f.bar}", at ${at} px down`,
    );
  }
}

/** One stop's band of bare ground, when it fills most of the screen. A person decides: a pause can be meant. */
async function bandAt(page, loaded, seen, viewport) {
  const bands = [...seen].filter((key) => key.startsWith("band|")).map((key) => Number(key.slice(5)));
  if (bands.length >= MOST_BANDS) return;
  const { top, rows } = emptyBand(decodePng(await page.screenshot({ animations: "disabled" })));
  if (rows < viewport.height * EMPTY_PART) return;
  const at = await page.evaluate(() => Math.round(scrollY));
  // Half a screen further on, the same band is still in view: it is said once.
  if (bands.some((y) => Math.abs(y - (at + top)) < viewport.height * 1.5)) return;
  seen.add(`band|${at + top}`);
  push(
    loaded.warn,
    "an empty band fills most of a screen while scrolling",
    `${rows} px of ${viewport.height} px with nothing on them, at ${at + top} px down`,
  );
}

/** One stop's text over a moving picture, judged on the pixels behind its lines. */
async function motionAt(page, loaded, seen) {
  const moving = await page.evaluate(textOverMotion, 16);
  if (!moving.length) return;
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
  await page.evaluate(() => document.querySelectorAll("[data-pomeranian-ink]").forEach((el) => el.removeAttribute("data-pomeranian-ink")));
}

// A pinned stage: a sticky element at least most of a screen tall, inside a section the
// page scrolls through for over a screen and a half, pinned at the top now. Runs inside the page.
function pinnedStages() {
  const stages = [];
  for (const [index, el] of [...document.querySelectorAll("body *")].entries()) {
    if (getComputedStyle(el).position !== "sticky") continue;
    const box = el.getBoundingClientRect();
    const track = el.parentElement?.getBoundingClientRect();
    if (!track || box.height < innerHeight * 0.8 || track.height < innerHeight * 1.5) continue;
    // Pinned where its own top puts it (under a sticky header too), and as wide as most of
    // the screen: a full-height sidebar or an element off the side is no stage.
    const pinnedAt = parseFloat(getComputedStyle(el).top) || 0;
    if (Math.abs(box.top - pinnedAt) > 2 || track.bottom < innerHeight + 2) continue;
    const left = Math.max(0, box.left);
    const right = Math.min(innerWidth, box.right);
    const bottom = Math.min(innerHeight, box.bottom);
    if (right - left < innerWidth * 0.5 || bottom - box.top <= 0) continue;
    stages.push({ index, x: left, y: Math.max(0, box.top), width: right - left, height: bottom - Math.max(0, box.top) });
  }
  return stages;
}

const STILL = 0.002;

/**
 * One stop of each pinned stage: a picture of it, against the stop before. A stage that moved
 * with the scroll and then shows the same picture for three steps or more, to the end of its
 * pin, has stopped (its frames ran out, its timeline ended early). A hold shorter than a
 * screen and a half is not this.
 */
async function stageAt(page, stages) {
  const now = await page.evaluate(pinnedStages);
  const y = await page.evaluate(() => Math.round(scrollY));
  for (const stage of now) {
    const shot = await page.screenshot({ clip: { x: stage.x, y: stage.y, width: stage.width, height: stage.height } });
    const track = stages.get(stage.index) ?? { moved: false, still: 0, from: y };
    if (track.shot) {
      if (changed(track.shot, shot) > STILL) Object.assign(track, { moved: true, still: 0, from: y });
      else track.still++;
    }
    Object.assign(track, { shot, at: y });
    stages.set(stage.index, track);
  }
}

function judgeStages(loaded, stages) {
  for (const track of stages.values())
    if (track.moved && track.still >= 3)
      push(
        loaded.warn,
        "a pinned scroll stage stopped moving before its end: the same picture from one point to the end of its pin",
        `from ${track.from} px to ${track.at} px down`,
      );
}

/** True when the page scrolls far enough to be swept unasked: more than a screen and a half. */
export const tallPage = (page) => page.evaluate(() => document.documentElement.scrollHeight > innerHeight * 1.5);

/**
 * Scrolls the page from the top to the end and records, in the page-as-loaded state, text a
 * picture is painted over at any stop, words running through a bar's words, and an empty
 * band. Asked for by name (`options.sweep`), also a late largest paint, dropped frames and
 * text over a moving picture.
 */
export async function scrollSweep(page, loaded, options) {
  const viewport = page.viewportSize();
  const whole = options.sweep;
  if (whole) await paintTiming(page, loaded, options, viewport.width < 600);
  await page.evaluate(() => window.scrollTo(0, 0));
  if (whole && viewport.width >= 600) await pointerFrames(page, loaded);
  const seen = new Set();
  const stages = new Map();
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const stops = reach(loaded, height, viewport.height);
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  const began = Date.now();
  for (let stop = 0; stop <= stops; stop++) {
    if (outOfTime(loaded, began, stop, stops)) break;
    if (stop) {
      if (whole) await startFrames(page);
      for (let k = 0; k < 4; k++) {
        await page.mouse.wheel(0, viewport.height / 8);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(450);
      if (whole) await stopFrames(page);
    }
    await coveredAt(page, loaded, seen, viewport);
    await underBarAt(page, loaded, seen);
    await bandAt(page, loaded, seen, viewport);
    if (whole) await motionAt(page, loaded, seen);
    await stageAt(page, stages);
    const end = await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 2);
    if (end) break;
  }
  judgeStages(loaded, stages);
  if (whole) judgeFrames(loaded, await takeFrames(page), "while scrolling");
  await page.evaluate(() => window.scrollTo(0, 0));
}
