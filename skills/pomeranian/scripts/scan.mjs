#!/usr/bin/env node
// pomeranian: the review's scan in one command.
//
//   node scan.mjs <url> [--widths 1440,390] [--page] [--out .pomeranian/review/scan.md]
//
// The critics' detectors each run once per width and print long reports; read one by one
// they cost a turn each. This runs the installed ones side by side on the running page
// (Impeccable's `detect`; with --page, Taste's `look.mjs`, or `inspect.mjs` before its 2.6), and writes one list: each
// finding once, with the widths it shows at. A finding that names a face the product
// ships is marked as the product's choice. It judges nothing and changes nothing: the
// list is what the critics and the polish read. A detector that is not installed is named.

import { execFile } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { houseOf } from "./house.mjs";
import { noted } from "./measure/journal.mjs";
import { isMain } from "./measure/main.mjs";
import { toolDirs } from "./measure/routing.mjs";
import { homeOf, onDisk, serveFolder } from "./measure/serve.mjs";

const TOOLS = {
  impeccable: ["impeccable", "scripts", "impeccable"],
  // Taste's check by its layout: look.mjs since 2.6, inspect.mjs before.
  taste: ["design-taste-frontend", "scripts", "look.mjs"],
  tasteBefore: ["design-taste-frontend", "scripts", "inspect.mjs"],
};

/** Where an installed tool's detector is, or null. */
function located(tool, dirs = toolDirs()) {
  return dirs.map((dir) => path.join(dir, ...TOOLS[tool])).find((file) => existsSync(file)) ?? null;
}

/** A command's output and why it gave none; a detector exits non-zero when it finds something, so only no output is a failure. */
function ran(command, args, cwd) {
  return new Promise((resolve) => {
    execFile(command, args, { cwd, timeout: 240_000, maxBuffer: 32 << 20 }, (error, stdout) => {
      const why = error?.killed ? "timed out" : (error?.code ?? "no output");
      resolve({ out: stdout || "", why: stdout ? null : String(why) });
    });
  });
}

/** A detector's JSON, or the reason it cannot be read: a detector that did not run is never a clean scan. */
function read({ out, why }, pick) {
  try {
    const list = pick(JSON.parse(out));
    return Array.isArray(list) ? { list } : { failed: "its output is not a list of findings" };
  } catch {
    return { failed: why ?? "its output is not JSON" };
  }
}

async function impeccable(file, url, widths) {
  const one = async (width) => {
    const { list, failed } = read(
      await ran(file, ["detect", url, "--json", "--viewport", `${width}x${width < 768 ? 844 : 900}`]),
      (json) => json,
    );
    if (failed) return { failed: `Impeccable at ${width} px did not run (${failed})` };
    return { findings: list.map((f) => ({ tool: "Impeccable", id: f.antipattern, level: f.severity, what: f.snippet || f.name, width })) };
  };
  return Promise.all(widths.map(one));
}

/** Taste's look at one width: what it says to fix or to review, in its own words. */
async function look(file, url, widths, out) {
  // It keeps its pictures where it is run: beside the scan, never in the product.
  const cwd = path.join(out, "taste");
  mkdirSync(cwd, { recursive: true });
  // It opens only a page on this machine: for any other address it is named, and the scan stands without it.
  if (!/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(url))
    return [{ note: "Taste did not run: its check reads a page on this machine only" }];
  const one = async (width) => {
    // A size, not a bare width: it takes any size, and only its five preset widths alone.
    const size = `${width}x${width < 768 ? 844 : 900}`;
    const { list, failed } = read(await ran("node", [file, url, "--at", size, "--json"], cwd), (json) =>
      json.views?.flatMap((view) => view.findings),
    );
    if (failed) return { failed: `Taste at ${width} px did not run (${failed})` };
    return { findings: list.map((f) => ({ tool: "Taste", id: f.code, level: f.level, what: `${f.what} (${f.where})`, width })) };
  };
  // One at a time: each run starts a browser of its own.
  const results = [];
  for (const width of widths) results.push(await one(width));
  return results;
}

async function taste(file, url, widths, out) {
  const args = [file, url, "--widths", widths.join(","), "--json", "--out", path.join(out, "taste")];
  const { list, failed } = read(await ran("node", args), (json) => json.findings);
  if (failed) return [{ failed: `Taste did not run (${failed})` }];
  return [
    { findings: list.map((f) => ({ tool: "Taste", id: f.id, level: String(f.level).toLowerCase(), what: f.message, width: f.width })) },
  ];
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
  // The whole name, never a part of a word: Inter is not named by "interactive".
  const names = faces.map((face) => [face, new RegExp(`(^|[^\\p{L}])${face.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}])`, "iu")]);
  const named = (what) => names.find(([, pattern]) => pattern.test(String(what)))?.[0];
  return findings.map((finding) => ({ ...finding, house: named(finding.what) ?? null }));
}

/** The list as text: failures first, one line each. */
export function listed(findings, missing = []) {
  const rank = (f) => (["fail", "error", "fix"].includes(f.level) ? 0 : 1);
  const lines = [...findings]
    .sort((a, b) => rank(a) - rank(b))
    .map((f) => {
      const house = f.house ? ` (names ${f.house}, a face the product ships: its choice)` : "";
      return `- ${f.tool} ${f.level} [${f.id}] ${String(f.what).replace(/\s+/g, " ").slice(0, 200)} @ ${f.widths.join(", ")} px${house}`;
    });
  const absent = missing.map((tool) => (/did not run/.test(tool) ? `- ${tool}` : `- ${tool}: not installed, so not run`));
  return [`Scan: ${findings.length} finding(s), each once.`, ...lines, ...absent].join("\n");
}

/** The faces the project ships; a project that cannot be read has none, and the scan still stands. */
function facesOf(folder) {
  try {
    return houseOf(folder).faces.map(([face]) => face);
  } catch {
    return [];
  }
}

const USAGE = "usage: node scan.mjs <url | folder | page.html> [--widths 1440,390] [--page] [--out .pomeranian/review/scan.md]";

/** A folder, or a page in one, is served for the length of the scan, as the measure does; an address is scanned as given. */
async function main(argv) {
  const flags = new Set(["--widths", "--out"]);
  const target = argv.find((arg, at) => !arg.startsWith("--") && !flags.has(argv[at - 1]));
  const widths = argv.includes("--widths") ? argv[argv.indexOf("--widths") + 1] : "1440,390";
  const known = new Set([...flags, "--page"]);
  const odd = argv.filter((arg) => arg.startsWith("--") && !known.has(arg));
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    return 0;
  }
  if (odd.length) {
    console.error(`scan: no such flag: ${odd.join(", ")}.\n${USAGE}`);
    return 2;
  }
  const lacking = [...flags].find((name) => argv.includes(name) && !argv[argv.indexOf(name) + 1]);
  if (lacking || !/^\d+(,\d+)*$/.test(widths)) {
    console.error(`scan: ${lacking ? `${lacking} needs a value` : `--widths takes sizes in px, as 1440,390: not ${widths}`}.\n${USAGE}`);
    return 2;
  }
  if (!target || (!/^https?:/.test(target) && !onDisk(target))) {
    console.error(
      target ? `scan: ${target} is not an address that answers over http, nor a folder or a page on this machine.\n${USAGE}` : USAGE,
    );
    return 2;
  }
  if (/^https?:/.test(target)) return scan(target, argv);
  let served;
  try {
    served = await serveFolder(target);
  } catch (error) {
    const advice =
      error.code === "SERVE_REFUSED"
        ? " The detectors read a served page: scan where a local server is allowed, or give the address of one that runs."
        : "";
    console.error(`scan: ${error.message}.${advice}`);
    return 2;
  }
  try {
    // Kept with the project the page belongs to, as the measure keeps its record; a typed --out stays where it was typed.
    const out = argv.includes("--out") ? ["--out", path.resolve(argv[argv.indexOf("--out") + 1])] : [];
    process.chdir(homeOf(served.root));
    return await scan(served.url, [...argv, ...out]);
  } finally {
    await served.close();
  }
}

async function scan(url, argv) {
  const flag = (name, fallback) => (argv.includes(name) ? argv[argv.lastIndexOf(name) + 1] : fallback);
  // A detector reads a page that does not answer as an empty one: that is no scan.
  const answers = await fetch(url, { signal: AbortSignal.timeout(15_000) }).then(
    (response) => response.ok,
    () => false,
  );
  if (!answers) {
    console.error(`scan: ${url} does not answer, so nothing was scanned. Serve the build first.`);
    return 2;
  }
  const widths = flag("--widths", "1440,390").split(",").map(Number);
  const out = path.resolve(flag("--out", ".pomeranian/review/scan.md"));
  mkdirSync(path.dirname(out), { recursive: true });
  const tools = {
    Impeccable: located("impeccable"),
    Taste: argv.includes("--page") ? (located("taste") ?? located("tasteBefore")) : undefined,
  };
  const missing = Object.keys(tools).filter((tool) => tools[tool] === null);
  const ranAll = (
    await Promise.all([
      tools.Impeccable ? impeccable(tools.Impeccable, url, widths) : [],
      tools.Taste ? (path.basename(tools.Taste) === "look.mjs" ? look : taste)(tools.Taste, url, widths, path.dirname(out)) : [],
    ])
  ).flat();
  const failed = ranAll.filter((one) => one.failed).map((one) => one.failed);
  const notes = ranAll.filter((one) => one.note).map((one) => one.note);
  const text = listed(marked(once(ranAll.flatMap((one) => one.findings ?? [])), facesOf(process.cwd())), [...missing, ...notes, ...failed]);
  writeFileSync(out, `${text}\n`);
  noted(process.cwd(), "scan", {
    findings: (text.match(/^- \w+ \w+ \[/gm) ?? []).length,
    absent: [...new Set([...missing, ...[...notes, ...failed].map((line) => line.split(" ")[0])])],
  });
  console.log(`${text}\nWritten to ${path.relative(process.cwd(), out)}.`);
  // A detector that was there and did not run is a failed scan, not a clean one.
  return failed.length ? 1 : 0;
}

if (isMain(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
