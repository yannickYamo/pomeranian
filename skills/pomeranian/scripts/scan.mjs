#!/usr/bin/env node
// pomeranian: the review's scan in one command.
//
//   node scan.mjs <url> [--widths 1440,390] [--page] [--out .pomeranian/review/scan.md]
//
// The critics' detectors each run once per width and print long reports; read one by one
// they cost a turn each. This runs the installed ones side by side on the running page
// (Impeccable's `detect`; with --page, Taste's `inspect.mjs`), and writes one list: each
// finding once, with the widths it shows at. A finding that names a face the product
// ships is marked as the product's choice. It judges nothing and changes nothing: the
// list is what the critics and the polish read. A detector that is not installed is named.

import { execFile } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { houseOf } from "./house.mjs";
import { isMain } from "./measure/main.mjs";
import { toolDirs } from "./measure/routing.mjs";

const TOOLS = {
  impeccable: ["impeccable", "scripts", "impeccable"],
  taste: ["design-taste-frontend", "scripts", "inspect.mjs"],
};

/** Where an installed tool's detector is, or null. */
function located(tool, dirs = toolDirs()) {
  return dirs.map((dir) => path.join(dir, ...TOOLS[tool])).find((file) => existsSync(file)) ?? null;
}

/** A command's output; a detector exits non-zero when it finds something, so that is not an error. */
function ran(command, args, cwd) {
  return new Promise((resolve) => {
    execFile(command, args, { cwd, timeout: 240_000, maxBuffer: 32 << 20 }, (error, stdout) => resolve(stdout || ""));
  });
}

const parsed = (text, fallback) => {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
};

async function impeccable(file, url, widths) {
  const one = async (width) => {
    const out = await ran(file, ["detect", url, "--json", "--viewport", `${width}x${width < 768 ? 844 : 900}`]);
    return parsed(out, []).map((f) => ({ tool: "Impeccable", id: f.antipattern, level: f.severity, what: f.snippet || f.name, width }));
  };
  return (await Promise.all(widths.map(one))).flat();
}

async function taste(file, url, widths, out) {
  const text = await ran("node", [file, url, "--widths", widths.join(","), "--json", "--out", path.join(out, "taste")]);
  return (parsed(text, {}).findings ?? []).map((f) => ({
    tool: "Taste",
    id: f.id,
    level: f.level.toLowerCase(),
    what: f.message,
    width: f.width,
  }));
}

/** Each finding once, with every width it shows at; the widest report of it is the one kept. */
export function once(findings) {
  const kept = new Map();
  for (const finding of findings) {
    const key = `${finding.tool}|${finding.id}|${String(finding.what)
      .replace(/\d+(\.\d+)?/g, "#")
      .slice(0, 60)}`;
    const seen = kept.get(key);
    if (seen) seen.widths.add(finding.width);
    else kept.set(key, { ...finding, widths: new Set([finding.width]) });
  }
  return [...kept.values()].map((finding) => ({ ...finding, width: undefined, widths: [...finding.widths].sort((a, b) => b - a) }));
}

/** Marks a finding that names a face the product ships: its choice, to be judged in context. */
export function marked(findings, faces) {
  const named = (what) => faces.find((face) => String(what).toLowerCase().includes(face.toLowerCase()));
  return findings.map((finding) => ({ ...finding, house: named(finding.what) ?? null }));
}

/** The list as text: failures first, one line each. */
export function listed(findings, missing = []) {
  const rank = (f) => (f.level === "fail" || f.level === "error" ? 0 : 1);
  const lines = [...findings]
    .sort((a, b) => rank(a) - rank(b))
    .map((f) => {
      const house = f.house ? ` (names ${f.house}, a face the product ships: its choice)` : "";
      return `- ${f.tool} ${f.level} [${f.id}] ${String(f.what).replace(/\s+/g, " ").slice(0, 200)} @ ${f.widths.join(", ")} px${house}`;
    });
  const absent = missing.map((tool) => `- ${tool}: not installed, so not run`);
  return [`Scan: ${findings.length} finding(s), each once.`, ...lines, ...absent].join("\n");
}

async function main(argv) {
  const url = argv.find((arg) => /^https?:/.test(arg));
  const flag = (name, fallback) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : fallback);
  if (!url) {
    console.error("usage: node scan.mjs <url> [--widths 1440,390] [--page] [--out .pomeranian/review/scan.md]");
    return 2;
  }
  const widths = flag("--widths", "1440,390").split(",").map(Number);
  const out = path.resolve(flag("--out", ".pomeranian/review/scan.md"));
  mkdirSync(path.dirname(out), { recursive: true });
  const tools = { Impeccable: located("impeccable"), Taste: argv.includes("--page") ? located("taste") : undefined };
  const missing = Object.keys(tools).filter((tool) => tools[tool] === null);
  const found = await Promise.all([
    tools.Impeccable ? impeccable(tools.Impeccable, url, widths) : [],
    tools.Taste ? taste(tools.Taste, url, widths, path.dirname(out)) : [],
  ]);
  const faces = houseOf(process.cwd()).faces.map(([face]) => face);
  const text = listed(marked(once(found.flat()), faces), missing);
  writeFileSync(out, `${text}\n`);
  console.log(`${text}\nWritten to ${path.relative(process.cwd(), out)}.`);
  return 0;
}

if (isMain(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
