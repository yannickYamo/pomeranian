// The command line: which flags exist, what each takes, and the options they make.
// Nothing here touches the browser or the disk, so it is tested on its own.

import { LIMITS } from "./limits.mjs";

const VALUE_FLAGS = new Set([
  "widths",
  "press",
  "max",
  "wait",
  "steps",
  "scale",
  "ready",
  "timeout",
  "shots",
  "inventory",
  "compare",
  "har",
  "sample",
  "summary",
  "config",
  "film",
  "film-fps",
  "film-ms",
]);
const SWITCHES = new Set([
  "decision",
  "json",
  "dark",
  "help",
  "page",
  "sweep",
  "axe",
  "full-shots",
  "agent-walk",
  "recheck",
  "packet",
  "long",
  "full",
  "before",
  "after",
]);
export const BEFORE_DIR = ".pomeranian/before";
export const AFTER_DIR = ".pomeranian/after";
const DEFAULT_TIMEOUT_S = 30;
const MAX_TIMEOUT_S = 3600;
export const USAGE =
  'usage: node measure.mjs <url | folder | page.html> [--widths 1280,390] [--steps <file.mjs>] [--scale 13,15,20] [--decision] [--press "<selector>"] [--dark] [--page] [--sweep] [--sample <hosts|none>] [--wait <ms>] [--max <n>] [--json] [--recheck] [--full] [--long] [--packet]\n' +
  '                        [--ready "<selector>"] [--timeout <s>] [--shots <dir>] [--full-shots] [--agent-walk] [--inventory <file.json>] [--compare <before.json>] [--har <file.har>] [--summary <file.md>] [--axe] [--config <file.json>] [--before | --after]\n' +
  '                        [--film "<selector>"|scroll|pointer] [--film-fps 12] [--film-ms 1200]\n' +
  "See optional/verify.md for what it checks and how to write a steps file.";

// The flags as written: `--name value`, `--name=value` or a switch; the first bare word is the url.
/** A whole number flag, or its default; anything else stops the run with the flag named. */
function count(value, fallback, name) {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${name} takes a whole number, not "${value}"`);
  return n;
}

export function readFlags(argv) {
  const flags = {};
  let url;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h") {
      flags.help = true;
      continue;
    }
    if (!arg.startsWith("--")) {
      // One address, and flags with two dashes: a stray word or `-steps` is never ignored.
      if (arg.startsWith("-") || url !== undefined) throw new Error(`unexpected argument ${arg}`);
      url = arg;
      continue;
    }
    const [name, inline] = arg.slice(2).split(/=(.*)/s);
    if (VALUE_FLAGS.has(name)) flags[name] = inline ?? argv[++i];
    else if (SWITCHES.has(name)) flags[name] = true;
    else throw new Error(`unknown flag --${name}`);
    if (flags[name] === undefined) throw new Error(`--${name} needs a value`);
  }
  return { url, flags };
}

/**
 * The command line as options, with every default filled in. A flag it does not know, a
 * missing value or a number out of range throws, naming the flag.
 * @param {string[]} argv the arguments after the script's name
 */
export function parseArgs(argv) {
  const { url, flags } = readFlags(argv);
  const numbers = (text) => String(text).split(",").map(Number);
  // A width may name its height too, as in 1366x768: a laptop screen is shorter than the default 800.
  const sizes = String(flags.widths ?? "1280,390")
    .split(",")
    .map((s) => s.trim().split("x").map(Number));
  if (!sizes.every(([w, hgt]) => w > 0 && (hgt === undefined || hgt > 0)))
    throw new Error("--widths needs numbers, as in 1280,390 or 1366x768");
  if (new Set(sizes.map(([w]) => w)).size < sizes.length) throw new Error("--widths names a width twice");
  for (const name of ["scale"]) {
    if (flags[name] !== undefined && !numbers(flags[name]).every((n) => n > 0)) throw new Error(`--${name} needs numbers, as in 1280,390`);
  }
  const timeout = Number(flags.timeout ?? DEFAULT_TIMEOUT_S);
  if (!(timeout >= 1 && timeout <= MAX_TIMEOUT_S))
    throw new Error(`--timeout needs a number of seconds from 1 to ${MAX_TIMEOUT_S}, as in 120`);
  const hosts = (text) =>
    text
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
  // A baseline (--before) and its counterpart after the work (--after) each keep their pictures and inventory.
  const keep = flags.after ? AFTER_DIR : flags.before ? BEFORE_DIR : null;
  return {
    url,
    widths: sizes.map(([w]) => w),
    heights: Object.fromEntries(sizes.filter(([, hgt]) => hgt).map(([w, hgt]) => [w, hgt])),
    scale: flags.scale ? numbers(flags.scale) : null,
    steps: flags.steps ?? null,
    press: flags.press ?? null,
    decision: Boolean(flags.decision),
    dark: Boolean(flags.dark),
    page: Boolean(flags.page),
    sweep: Boolean(flags.sweep || flags.page),
    help: Boolean(flags.help),
    json: Boolean(flags.json),
    // An inventory needs every state read, so it is never a recheck.
    full: Boolean(flags.full || keep),
    recheck: Boolean(flags.recheck && !flags.inventory && !flags.compare),
    // Short by default: a long report gets cut by the reader and measured again to see the rest.
    packet: Boolean(flags.packet || flags.recheck || !flags.long),
    failed: null,
    maxShown: count(flags.max, 6, "--max"),
    settle: count(flags.wait, 800, "--wait"),
    ready: flags.ready ?? null,
    timeoutMs: timeout * 1000,
    // The baseline of an existing product: every state read, pictured and inventoried, kept in BEFORE_DIR.
    before: Boolean(flags.before || flags.after),
    after: Boolean(flags.after),
    shots: flags.shots ?? keep,
    fullShots: Boolean(flags["full-shots"]),
    agentWalk: Boolean(flags["agent-walk"]),
    inventory: flags.inventory ?? (keep ? `${keep}/inventory.json` : null),
    compare: flags.compare ?? null,
    har: flags.har ?? null,
    sample: flags.sample ? hosts(flags.sample) : null,
    summary: flags.summary ?? null,
    axe: Boolean(flags.axe),
    config: flags.config ?? null,
    film: flags.film
      ? { what: flags.film, fps: count(flags["film-fps"], 12, "--film-fps") || 12, ms: count(flags["film-ms"], 1200, "--film-ms") }
      : null,
    limits: LIMITS,
  };
}
