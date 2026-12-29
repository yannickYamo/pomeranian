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

const MENGTO = "https://github.com/MengTo/Skills";
const MENGTO_TREE = "https://api.github.com/repos/MengTo/Skills/git/trees/HEAD?recursive=1";
const MENGTO_RAW = "https://raw.githubusercontent.com/MengTo/Skills/HEAD/";
// Meng To's skills that are kept out of the pieces. A house style sets a whole page's look,
// which the design lead deals from the customer; a tool's basics or a check another routed
// tool already gives would be a second one; a game's characters are not a product's front end.
const MENGTO_OUT = {
  "house style": [
    "agency-grid-layout-minimal",
    "blue-cloudy-clean-modern",
    "blue-laser-clean-glass-layout",
    "book-serif-index",
    "bright-green-tech-system-webgl",
    "clean-minimal-beige-light-mode",
    "compose-a-woodland-landing-page",
    "dark-blue-contrasting-clean",
    "dark-glass-clean-layout",
    "design-neoclassical-pages",
    "dither-laser-dark-mode",
    "documentary-brutalist-agency",
    "editorial-portfolio-chapters",
    "editorial-service-booking",
    "editorial-tech",
    "framed-grid-layout",
    "framed-tech-dark-border-gradient",
    "funky-purple-container-tech",
    "glass-dark-mode-clock",
    "glass-dark-ui",
    "high-contrast-skeuomorphic-clean",
    "image-first-grid-layout",
    "landing-page",
    "light-mode-paper-technical",
    "mesh-gradient-dark-blue-clean",
    "neoclassical-ledger-ui",
    "nested-container-clean-agency",
    "operational-enterprise-ai",
    "orange-clean-paper-saas",
    "pricing-page",
    "product-proof-saas",
    "segmented-field-menu",
    "skeuomorphic-ui",
    "solar-duotone-bold",
    "split-layout-technical",
    "sylva-field-guide-layout",
    "tech-green-dark-mode-modern",
    "technical-wireframe-info-layout",
    "webgl-landing-steering",
    "scroll-world-storytelling",
    "cinematic-scroll-storytelling",
  ],
  "another routed tool's": [
    "gsap",
    "tailwindcss",
    "threejs",
    "image-to-code",
    "audit-ai-design-slop",
    "no-ai-design-slop",
    "design-first-ui-prompting",
    "build-awwwards-quality-sites",
    "html-demo",
    "animation-systems",
    "thinking-orbs",
    "cinematic-gsap-lenis-motion-system",
  ],
  "a game's": [
    "animate-ashwyrm-moves",
    "build-ashwyrm-character",
    "rig-modular-characters",
    "simulate-character-cloth",
    "model-retro-consoles",
    "inspect-game-cartridges",
    "build-a-cyberpunk-room",
  ],
};
const MENGTO_KEPT = ["web-design", "ui", "3d"];

/** Meng To's effect recipes, one row per skill: its own one-line description and how to take it. */
export function mengto(skills) {
  const out = new Set(Object.values(MENGTO_OUT).flat());
  return skills
    .filter((s) => MENGTO_KEPT.includes(s.category) && !out.has(s.name))
    .map((s) => ({
      tool: "mengto-skills",
      title: `Meng To ${s.name.replace(/-/g, " ")}`,
      where: `${MENGTO}/tree/main/agent-skills/${s.category}/${s.name}`,
      summary: String(s.description ?? "").slice(0, 400),
      use: `npx skills add MengTo/Skills --skill ${s.name} (or copy agent-skills/${s.category}/${s.name}); its recipe, in the direction's type, palette and motion`,
    }));
}

/** A SKILL.md's name and description, from its front matter. */
export const frontMatter = (text) => {
  const head = String(text).split(/^---\s*$/m)[1] ?? "";
  const field = (k) =>
    head
      .match(new RegExp(`^${k}:\\s*(.*)$`, "m"))?.[1]
      ?.replace(/^["']|["']$/g, "")
      .trim() ?? "";
  return { name: field("name"), description: field("description") };
};

export async function mengtoSkills(read) {
  const tree = await read(MENGTO_TREE);
  const files = tree.tree.map((t) => t.path).filter((p) => /^agent-skills\/[^/]+\/[^/]+\/SKILL\.md$/.test(p));
  const skills = [];
  const dropped = [];
  for (const file of files) {
    const [, category, name] = file.split("/");
    if (!MENGTO_KEPT.includes(category)) continue;
    const response = await fetch(MENGTO_RAW + file);
    if (response.ok) skills.push({ category, name, description: frontMatter(await response.text()).description });
    else dropped.push(`${name} (${response.status})`);
  }
  // A catalogue read in part is not written as if it were whole.
  if (dropped.length) throw new Error(`${dropped.length} skill(s) could not be read, so nothing was written: ${dropped.join(", ")}`);
  return skills;
}

async function main(argv = []) {
  // It reads three catalogues over the network and rewrites a file of the skill: never on a mistyped argument.
  if (argv.length) {
    const help = argv.includes("--help") || argv.includes("-h");
    console[help ? "log" : "error"](
      "usage: node index-remote.mjs   (no arguments: reads the online catalogues and rewrites assets/pieces-remote.json)",
    );
    return help ? 0 : 2;
  }
  const read = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json();
  };
  const pieces = [
    ...reactBits(await read(REACT_BITS)),
    ...fontshare(await read(`${FONTSHARE}?limit=500`)),
    ...mengto(await mengtoSkills(read)),
  ];
  const file = {
    read: new Date().toISOString().slice(0, 10),
    from: [REACT_BITS, FONTSHARE, MENGTO],
    licence: {
      "react-bits": "MIT with Commons Clause: only names, descriptions and links are kept here",
      fontshare: "each face's own, named in its row",
      "mengto-skills": "MIT: names, one-line descriptions and links are kept here",
    },
    pieces,
  };
  writeFileSync(OUT, `${JSON.stringify(file, null, 1)}\n`);
  console.log(`${pieces.length} pieces written to assets/pieces-remote.json`);
  return 0;
}

if (isMain(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
