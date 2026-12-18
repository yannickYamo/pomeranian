#!/usr/bin/env node
// pomeranian: writes assets/pieces-remote.json, the components of registries that live online
// (React Bits), one row per component with its description and install line, so `route.mjs
// --find` can name an exact piece without a network call. Run when a registry adds pieces;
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
  const response = await fetch(REACT_BITS);
  if (!response.ok) throw new Error(`${REACT_BITS}: ${response.status}`);
  const pieces = reactBits(await response.json());
  const file = {
    read: new Date().toISOString().slice(0, 10),
    from: [REACT_BITS],
    licence: { "react-bits": "MIT with Commons Clause" },
    pieces,
  };
  writeFileSync(OUT, `${JSON.stringify(file, null, 1)}\n`);
  console.log(`${pieces.length} pieces written to assets/pieces-remote.json`);
}

if (isMain(import.meta.url)) await main();
