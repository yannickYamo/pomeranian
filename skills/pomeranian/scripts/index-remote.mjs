#!/usr/bin/env node
// pomeranian: writes assets/pieces-remote.json, the pieces of catalogues that live online (React
// Bits' components, Fontshare's typefaces), one row each with its description and the line that
// brings it in, so `route.mjs --find` can name an exact piece without a network call. Run when a registry adds pieces;
// the file is kept with the skill and records when and from where it was read.
//
//   node scripts/index-remote.mjs
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./measure/main.mjs";

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/pieces-remote.json");
const REACT_BITS = "https://reactbits.dev/r/registry.json";
const SHADCN = "npx shadcn@4.24.1 add";
const FONTSHARE = "https://api.fontshare.com/v2/fonts";
const LICENCES = { itf_ffl: "ITF Free Font License, free for commercial use", sil_ofl: "SIL Open Font License" };

const plain = (html) =>
  String(html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Fontshare's typefaces, one row per family: what it is and is for, and its stylesheet line. */
export function fontshare(catalogue) {
  return (catalogue.fonts ?? []).map((font) => {
    const weights = [...new Set((font.styles ?? []).map((style) => style.weight?.number).filter(Boolean))].sort((a, b) => a - b);
    const tags = (font.font_tags ?? []).map((tag) => tag.name).join(", ");
    const story = plain(font.story)
      .split(/(?<=\.)\s/)
      .slice(0, 2)
      .join(" ");
    return {
      tool: "fontshare",
      title: `Fontshare ${font.name} (${String(font.category).toLowerCase()} typeface)`,
      where: `https://www.fontshare.com/fonts/${font.slug}`,
      summary: `${story}${tags ? ` For: ${tags}.` : ""}`.slice(0, 400),
      use: `<link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=${font.slug}@${weights.join(",") || 400}&display=swap"> (${LICENCES[font.license_type] ?? font.license_type}; self-host the files for production)`,
    };
  });
}

/** React Bits' registry as one row per component: its four variants (JS or TS, CSS or Tailwind) are one piece. */
export function reactBits(registry) {
  const byName = new Map();
  for (const item of registry.items ?? []) {
    const base = item.name.replace(/-(JS|TS)(-(CSS|TW))?$/, "");
    const entry = byName.get(base) ?? { item, names: [] };
    entry.names.push(item.name);
    byName.set(base, entry);
  }
  return [...byName.entries()].map(([base, { item, names }]) => {
    // The TypeScript and Tailwind variant first, as a shadcn project takes it; the rest named.
    const first = ["TS-TW", "TS", "TS-CSS", "JS-TW", "JS", "JS-CSS"].map((v) => `${base}-${v}`).find((n) => names.includes(n)) ?? names[0];
    const others = names.filter((n) => n !== first).map((n) => n.slice(base.length + 1));
    return {
      tool: "react-bits",
      title: `React Bits ${item.title ?? base}`,
      where: `https://reactbits.dev/r/${first}`,
      summary: item.description ?? "",
      use: `${SHADCN} https://reactbits.dev/r/${first}${others.length ? ` (also ${others.join(", ")})` : ""}${item.dependencies?.length ? `; brings ${item.dependencies.join(", ")}` : ""}`,
    };
  });
}

async function main() {
  const read = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json();
  };
  const pieces = [...reactBits(await read(REACT_BITS)), ...fontshare(await read(`${FONTSHARE}?limit=500`))];
  const file = {
    read: new Date().toISOString().slice(0, 10),
    from: [REACT_BITS, FONTSHARE],
    licence: {
      "react-bits": "MIT with Commons Clause: only names, descriptions and links are kept here",
      fontshare: "each face's own, named in its row",
    },
    pieces,
  };
  writeFileSync(OUT, `${JSON.stringify(file, null, 1)}\n`);
  console.log(`${pieces.length} pieces written to assets/pieces-remote.json`);
}

if (isMain(import.meta.url)) await main();
