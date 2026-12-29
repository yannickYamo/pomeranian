#!/usr/bin/env node
// pomeranian: install or update a copied install in one command, from a clone.
//
//   node install.mjs [--to <folder>]      (default: ~/.claude)
//
// Copies the two skills into <folder>/skills and the agents into <folder>/agents,
// all from this clone, so the parts never end up on different versions. The installed
// skill's node_modules are kept; everything else in the two skill folders is replaced.
// Run it again after `git pull` to update. Nothing else is touched and nothing is fetched.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./measure/main.mjs";
import { VERSION } from "./version.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const KEPT = new Set(["node_modules"]);
const LEFT = new Set(["node_modules", ".pomeranian"]);

/** Copies both skills and the agents of the clone at `repo` into `to`. Returns what was written. */
export function install(to, repo = REPO) {
  if (!existsSync(path.join(repo, "agents")) || !existsSync(path.join(repo, "skills", "pomeranian-review")))
    throw new Error("install.mjs runs from a clone of the repository: this copy has no agents or review skill beside it");
  const written = [];
  for (const skill of ["pomeranian", "pomeranian-review"]) {
    const target = path.join(to, "skills", skill);
    mkdirSync(target, { recursive: true });
    // What an older version left behind goes; the installed dependencies stay.
    for (const name of readdirSync(target)) if (!KEPT.has(name)) rmSync(path.join(target, name), { recursive: true, force: true });
    cpSync(path.join(repo, "skills", skill), target, { recursive: true, filter: (from) => !LEFT.has(path.basename(from)) });
    written.push(target);
  }
  mkdirSync(path.join(to, "agents"), { recursive: true });
  for (const name of readdirSync(path.join(repo, "agents")).filter((file) => /^pomeranian.*\.md$/.test(file))) {
    cpSync(path.join(repo, "agents", name), path.join(to, "agents", name));
    written.push(path.join(to, "agents", name));
  }
  return written;
}

const USAGE = "usage: node install.mjs [--to <folder>]   (default: ~/.claude)";

/**
 * Where an install goes, from its arguments, or why it does not go. Installing replaces what
 * is in the target, so an argument that is not understood stops it: never the default folder instead.
 */
export function targetOf(argv, repo = REPO) {
  const at = argv.indexOf("--to");
  const odd = argv.filter((arg, i) => arg !== "--to" && !(at >= 0 && i === at + 1));
  if (odd.length) return { problem: `not understood: ${odd.join(" ")}` };
  if (at >= 0 && (!argv[at + 1] || argv[at + 1].startsWith("-"))) return { problem: "--to needs a folder" };
  const to = path.resolve(at >= 0 ? argv[at + 1] : path.join(os.homedir(), ".claude"));
  return to === repo ? { problem: `${to} is this clone itself: installing into it would replace its own skills` } : { to };
}

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    return 0;
  }
  const { to, problem } = targetOf(argv);
  if (problem) {
    console.error(
      `install: ${problem}. Nothing was installed.${problem.startsWith("not understood") || problem.startsWith("--to") ? `\n${USAGE}` : ""}`,
    );
    return 2;
  }
  try {
    const written = install(to);
    console.log(`pomeranian ${VERSION} installed in ${to}: ${written.length} parts, all on one version.`);
    if (!existsSync(path.join(to, "skills", "pomeranian", "node_modules")))
      console.log(`The measure needs its dependencies once: cd ${path.join(to, "skills", "pomeranian")} && npm install`);
    return 0;
  } catch (error) {
    console.error(error.message);
    return 2;
  }
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
