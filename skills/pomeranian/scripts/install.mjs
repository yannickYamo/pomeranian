#!/usr/bin/env node
// pomeranian: install or update a copied install in one command, from a clone.
//
//   node install.mjs [--to <folder>]      (default: ~/.claude)
//
// Copies the two skills into <folder>/skills and the four agents into <folder>/agents,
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

function main(argv) {
  const at = argv.indexOf("--to");
  const to = path.resolve(at >= 0 && argv[at + 1] ? argv[at + 1] : path.join(os.homedir(), ".claude"));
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
