#!/usr/bin/env node
// pomeranian: what the product already ships, read from its own files.
//
//   node house.mjs [project folder]
//
// A product that exists has a look: its faces, its colours, its components. A build that
// does not read them invents a second identity, and a critic's house rule then flags the
// first as a mistake. This prints what the project's styles and settings already use, for
// the brief's House line. What it lists is chosen: built on, never replaced, never a tell.
// It reads source text only: no browser, no network, nothing written.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { isMain } from "./measure/main.mjs";

const SKIP = new Set(["node_modules", "dist", "build", "out", "coverage", "vendor", "public"]);
const STYLED = /\.(css|scss|less|html|vue|svelte|astro|[jt]sx?|mjs|cjs)$/;
const GENERIC = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "system-ui",
  "inherit",
  "initial",
  "unset",
  "cursive",
  "fantasy",
  "arial",
  "helvetica",
  "times new roman",
  "georgia",
  "courier new",
  "verdana",
]);
const MAX_FILES = 4000;

// A folder that cannot be read or a link that leads nowhere is skipped, never a crash.
const listed = (dir) => {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};
const sizeOf = (file) => {
  try {
    return statSync(file).size;
  } catch {
    return Infinity;
  }
};

/** The project's own source files that can carry style, dot-folders and build output left out. */
function sources(folder) {
  const found = [];
  const walk = (dir) => {
    for (const entry of listed(dir)) {
      if (entry.name.startsWith(".") || SKIP.has(entry.name) || found.length >= MAX_FILES) continue;
      const at = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(at);
      else if (STYLED.test(entry.name) && sizeOf(at) < 400_000) found.push(at);
    }
  };
  walk(folder);
  return found;
}

// A count per name, most used first.
const tally = (names) => [...names.reduce((m, n) => m.set(n, (m.get(n) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);

/** The faces a text names: font-family lists, @font-face, and fonts loaded by a framework or package. */
export function facesIn(text) {
  const faces = [];
  // The first name of a stack is the face chosen; the rest are its fallbacks.
  for (const [, list] of text.matchAll(/font-family\s*:\s*([^;}{]+)/gi))
    faces.push(
      list
        .split(",")[0]
        .trim()
        .replace(/^["']|["']$/g, ""),
    );
  for (const [, name] of text.matchAll(/["']@fontsource(?:-variable)?\/([a-z0-9-]+)/gi)) faces.push(name.replace(/-/g, " "));
  for (const [, names] of text.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']next\/font\/google["']/g))
    for (const name of names.split(",")) faces.push(name.trim().replace(/_/g, " "));
  return faces.filter(
    (name) => /^[\p{L}][\p{L}\p{N} ._-]*$/u.test(name) && !GENERIC.has(name.toLowerCase()) && !/^(blinkmac|ui-)/i.test(name),
  );
}

/** The colours a text sets as custom properties: `--name: <colour>`. */
export function coloursIn(text) {
  return [...text.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-f]{3,8}\b|(?:rgb|hsl|oklch|oklab|lab|lch)a?\([^)]*\))/gi)].map(
    ([, name, value]) => `${name} ${value}`,
  );
}

// A template, a brand folder or reference decks are a house too, before any code exists.
const REFERENCE_FOLDER = /^(design[-_ ]?refs?|brand(ing)?|references?|templates?|style[-_ ]?guide|design[-_ ]?system)$/i;
const REFERENCE_FILE =
  /\.(pptx|potx|key|fig|sketch|ase|indd)$|(brand|guideline|template|style[-_ ]?guide)[^/]*\.(pdf|md|json)$|^tokens[^/]*\.json$/i;

/** Design files and folders in the project's top two levels: where a template or a brand lives. */
export function referencesIn(folder) {
  const found = [];
  const look = (dir, depth) => {
    for (const entry of listed(dir)) {
      if (entry.name.startsWith(".") || SKIP.has(entry.name)) continue;
      const at = path.relative(folder, path.join(dir, entry.name));
      if (entry.isDirectory()) {
        if (REFERENCE_FOLDER.test(entry.name)) found.push(`${at}/`);
        else if (depth < 1) look(path.join(dir, entry.name), depth + 1);
      } else if (REFERENCE_FILE.test(entry.name)) found.push(at);
    }
  };
  look(folder, 0);
  return found.slice(0, 8);
}

/** What the project in `folder` already ships: faces, colour tokens, its component kit and design files. */
export function houseOf(folder) {
  const texts = sources(folder).map((file) => readFileSync(file, "utf8"));
  const has = (name) => existsSync(path.join(folder, name));
  let packages = {};
  try {
    const pkg = JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8"));
    packages = { ...pkg.dependencies, ...pkg.devDependencies };
  } catch {
    // no package file: a plain page
  }
  const kits = [
    "tailwindcss",
    "@radix-ui/themes",
    "@mui/material",
    "@chakra-ui/react",
    "antd",
    "bootstrap",
    "@mantine/core",
    "motion",
    "gsap",
  ];
  return {
    faces: tally(texts.flatMap(facesIn)).slice(0, 6),
    colours: [...new Set(texts.flatMap(coloursIn))].slice(0, 16),
    kit: [...(has("components.json") ? ["shadcn (components.json)"] : []), ...kits.filter((name) => packages[name])],
    files: ["DESIGN.md", "PRODUCT.md", "AGENTS.md", "CLAUDE.md"].filter(has),
    references: referencesIn(folder),
  };
}

/** True when the project has a look of its own to build on. */
// A scaffold's defaults (one face, a background and a foreground) are not a brand.
export const hasHouse = (house) =>
  Boolean(house.references.length || house.files.includes("DESIGN.md") || (house.faces.length && house.colours.length >= 4));

/**
 * True when the only look in the project is a DESIGN.md with nothing built on it: no face,
 * no colour token, no kit, no brand file. That is a draft of a direction, written before
 * the first screen, and not yet the product's own look.
 */
export const draftHouse = (house) =>
  house.files.includes("DESIGN.md") && !house.references.length && !house.faces.length && !house.colours.length && !house.kit.length;

function print({ faces, colours, kit, files, references }) {
  if (!faces.length && !colours.length && !kit.length && !files.length && !references.length)
    return console.log("House: nothing shipped yet. The look is the brief's to choose.");
  console.log("House (what the product already ships: chosen, built on, never a tell):");
  if (faces.length) console.log(`- Faces: ${faces.map(([name, n]) => `${name} (${n})`).join(", ")}`);
  if (colours.length) console.log(`- Colour tokens: ${colours.join("; ")}`);
  if (kit.length) console.log(`- Built with: ${kit.join(", ")}`);
  if (references.length) console.log(`- Template and brand files: ${references.join(", ")}`);
  if (files.length) console.log(`- Read first: ${files.join(", ")}`);
}

if (isMain(import.meta.url)) print(houseOf(path.resolve(process.argv[2] ?? ".")));
