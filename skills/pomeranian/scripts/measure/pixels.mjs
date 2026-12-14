// Text on a picture, read from the pixels behind it. The page marks such text and keeps
// its lines and ink (probes/text.mjs, `pictured`); here its ink is made clear for one
// screenshot, so what is left under each line is the picture alone, and each line is
// judged against those pixels. The same screenshot shows whether a named drawing stands
// out from its own ground at all.

import { inflateSync } from "node:zlib";

import { firstLine, push } from "./report.mjs";

const SIGNATURE = "89504e470d0a1a0a";

/**
 * A PNG as rows of RGBA bytes. Takes the 8-bit, non-interlaced RGB and RGBA files a browser
 * writes for a screenshot; anything else throws, naming what it is.
 * @param {Buffer} file
 * @returns {{width: number, height: number, data: Uint8Array}} four bytes per pixel
 */
export function decodePng(file) {
  if (file.subarray(0, 8).toString("hex") !== SIGNATURE) throw new Error("not a PNG");
  let width = 0;
  let height = 0;
  let type = 0;
  const parts = [];
  for (let at = 8; at + 8 <= file.length;) {
    const length = file.readUInt32BE(at);
    const name = file.toString("latin1", at + 4, at + 8);
    const body = file.subarray(at + 8, at + 8 + length);
    if (name === "IHDR") {
      [width, height, type] = [body.readUInt32BE(0), body.readUInt32BE(4), body[9]];
      if (body[8] !== 8 || (type !== 2 && type !== 6) || body[12] !== 0)
        throw new Error(`a PNG of depth ${body[8]}, colour type ${type}, interlace ${body[12]}`);
    } else if (name === "IDAT") parts.push(body);
    else if (name === "IEND") break;
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts));
  const step = type === 6 ? 4 : 3;
  const stride = width * step;
  const rows = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) unfilter(raw, rows, y, stride, step);
  const data = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < width * height; i++, j += step) {
    data.set([rows[j], rows[j + 1], rows[j + 2], step === 4 ? rows[j + 3] : 255], i * 4);
  }
  return { width, height, data };
}

/** Undoes one row's PNG filter, from `raw` (a filter byte, then the row) into `rows`. */
function unfilter(raw, rows, y, stride, step) {
  const filter = raw[y * (stride + 1)];
  const from = y * (stride + 1) + 1;
  const at = y * stride;
  for (let x = 0; x < stride; x++) {
    const left = x >= step ? rows[at + x - step] : 0;
    const up = y > 0 ? rows[at + x - stride] : 0;
    const corner = x >= step && y > 0 ? rows[at + x - stride - step] : 0;
    let add = 0;
    if (filter === 1) add = left;
    else if (filter === 2) add = up;
    else if (filter === 3) add = (left + up) >> 1;
    else if (filter === 4) {
      const guess = left + up - corner;
      const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
      add = a <= b && a <= c ? left : b <= c ? up : corner;
    } else if (filter !== 0) throw new Error(`a PNG row with filter ${filter}`);
    rows[at + x] = (raw[from + x] + add) & 255;
  }
}

const channel = (value) => {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const luminance = (r, g, b) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

/**
 * How a line of text reads on the pixels behind it: the contrast its ink makes with each
 * pixel under its lines, taken at the weakest tenth, so a few stars or a sparkle behind one
 * letter do not decide it but a bright patch under a word does.
 * @param {{width: number, height: number, data: Uint8Array}} image
 * @param {number[][]} lines [left, top, right, bottom] in the image's pixels
 * @param {number[]} ink [r, g, b, alpha]
 * @returns {number|null} the contrast ratio, or null when no pixel was under the lines
 */
export function contrastOnPixels(image, lines, ink) {
  const ratios = [];
  const [r, g, b, alpha] = ink;
  for (const [left, top, right, bottom] of lines) {
    for (let y = Math.max(0, top); y < Math.min(image.height, bottom); y++) {
      for (let x = Math.max(0, left); x < Math.min(image.width, right); x++) {
        const i = (y * image.width + x) * 4;
        const [pr, pg, pb] = [image.data[i], image.data[i + 1], image.data[i + 2]];
        const under = luminance(pr, pg, pb);
        const over = luminance(r * alpha + pr * (1 - alpha), g * alpha + pg * (1 - alpha), b * alpha + pb * (1 - alpha));
        const [hi, lo] = over > under ? [over, under] : [under, over];
        ratios.push((hi + 0.05) / (lo + 0.05));
      }
    }
  }
  if (!ratios.length) return null;
  ratios.sort((m, n) => m - n);
  return ratios[Math.floor(ratios.length * 0.1)];
}

/**
 * How far a drawing stands out from its own ground: the contrast that its strongest
 * five-hundredth of pixels makes with the commonest colour in its box. A few lines are
 * enough to pass; under 3:1 (WCAG 1.4.11) nothing in it can be made out.
 * @param {{width: number, height: number, data: Uint8Array}} image
 * @param {number[]} box [left, top, right, bottom] in the image's pixels
 * @returns {number|null} the contrast ratio, or null when the box holds no pixel
 */
export function drawingContrast(image, [left, top, right, bottom]) {
  const shades = new Map();
  const lights = [];
  for (let y = Math.max(0, top); y < Math.min(image.height, bottom); y++) {
    for (let x = Math.max(0, left); x < Math.min(image.width, right); x++) {
      const i = (y * image.width + x) * 4;
      const [r, g, b] = [image.data[i], image.data[i + 1], image.data[i + 2]];
      const shade = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      const light = luminance(r, g, b);
      const seen = shades.get(shade) ?? shades.set(shade, { count: 0, light }).get(shade);
      seen.count++;
      lights.push(light);
    }
  }
  if (!lights.length) return null;
  const ground = [...shades.values()].reduce((most, shade) => (shade.count > most.count ? shade : most)).light;
  const ratios = lights.map((light) => (Math.max(light, ground) + 0.05) / (Math.min(light, ground) + 0.05)).sort((m, n) => m - n);
  return ratios[Math.floor(ratios.length * 0.998)];
}

/** Hides the marked text's ink for one screenshot, then puts the page back as it was. */
export async function pictureWithoutInk(page) {
  const style = await page.addStyleTag({
    content: "[data-pomeranian-ink]{color:transparent!important;-webkit-text-fill-color:transparent!important;transition:none!important}",
  });
  try {
    return await page.screenshot({ type: "png", scale: "css", caret: "hide", timeout: 15_000 });
  } finally {
    await style.evaluate((el) => el.remove()).catch(() => {});
  }
}

const FAILS = "text on a picture under WCAG AA (read from the pixels behind it)";
const FAINT = "a drawing too faint to read: nothing in it reaches 3:1 against its own ground (WCAG 1.4.11)";

// The text a state found on a picture, each line against the picture's own pixels.
function judgePictured(image, pictured, result) {
  let read = 0;
  for (const { label, ink, needed, lines } of pictured) {
    const ratio = contrastOnPixels(image, lines, ink);
    if (ratio === null) continue;
    read++;
    if (ratio + 0.005 < needed)
      push(result.fail, FAILS, `${label} is ${ratio.toFixed(2)}:1 where the picture is least kind to it, needs ${needed}:1`);
  }
  if (pictured.length) push(result.info, "text on a picture, read from its pixels", String(read));
}

/**
 * Judges from one screenshot what only pixels show: the text a state found on a picture,
 * and each named drawing against its own ground; then takes the marks off the page. A
 * screenshot that cannot be taken or read leaves both to the eye, and says so.
 */
export async function pictureContrast(page, result) {
  const pictured = result.pictured ?? [];
  const drawings = result.drawings ?? [];
  delete result.pictured;
  delete result.drawings;
  if (!pictured.length && !drawings.length) return;
  try {
    const image = decodePng(await pictureWithoutInk(page));
    judgePictured(image, pictured, result);
    for (const { label, box } of drawings) {
      const ratio = drawingContrast(image, box);
      if (ratio !== null && ratio < 3) push(result.fail, FAINT, `${label}: its strongest lines are ${ratio.toFixed(2)}:1`);
    }
  } catch (error) {
    push(
      result.info,
      "text on a picture or gradient (check contrast by eye)",
      `${pictured.length + drawings.length}: the picture could not be read (${firstLine(error)})`,
    );
  } finally {
    await page
      .evaluate(() => document.querySelectorAll("[data-pomeranian-ink]").forEach((el) => el.removeAttribute("data-pomeranian-ink")))
      .catch(() => {});
  }
}

/**
 * The tallest run of empty rows in a screenshot: a row is empty when it is one colour from
 * edge to edge, as bare ground is and a picture, a line of text or a rule is not.
 * @param {{width: number, height: number, data: Uint8Array}} image
 * @returns {{top: number, rows: number}} where the run starts and how many rows it has
 */
export function emptyBand({ width, height, data }) {
  const best = { top: 0, rows: 0 };
  let top = 0;
  for (let y = 0; y <= height; y++) {
    let empty = y < height;
    for (let x = 4; empty && x < width; x += 4) {
      const at = (y * width + x) * 4;
      const from = y * width * 4;
      empty = Math.abs(data[at] - data[from]) + Math.abs(data[at + 1] - data[from + 1]) + Math.abs(data[at + 2] - data[from + 2]) <= 12;
    }
    if (empty) continue;
    if (y - top > best.rows) Object.assign(best, { top, rows: y - top });
    top = y + 1;
  }
  return best;
}
