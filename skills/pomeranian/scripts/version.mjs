// pomeranian: which version is running, and whether its parts agree. The scripts, the two
// skills and the four agents are installed as separate files, so a copy or another
// installer can leave them on different versions: the scripts then name steps the agent's
// text has never heard of, or the reverse, and a run quietly loses its routing, its checks
// or its reader. Each part carries the version in its frontmatter; this reads them.
//
// A project also keeps the version its run began on (.pomeranian/version): an install
// replaced by an older one in the middle of a run is said at the next command, not found
// at the end.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** The version of the scripts that are running. */
export const VERSION = JSON.parse(readFileSync(path.join(SKILL, "package.json"), "utf8")).version;
const PIN = path.join(".pomeranian", "version");
// Where each part sits beside the skill, in a clone, a plugin and a copied install alike.
const PARTS = [
  ["the pomeranian skill", "SKILL.md"],
  ["the pomeranian-review skill", "../pomeranian-review/SKILL.md"],
  ...[
    "pomeranian",
    "pomeranian-builder",
    "pomeranian-direction",
    "pomeranian-judge",
    "pomeranian-lead-impeccable",
    "pomeranian-lead-taste",
  ].map((name) => [`the ${name} agent`, `../../agents/${name}.md`]),
];

/** The version a skill or agent file carries in its frontmatter, or null when it has none. */
export function stampOf(text) {
  const front = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "";
  return /^\s*version:\s*["']?(\d+\.\d+\.\d+)["']?\s*$/m.exec(front)?.[1] ?? null;
}

/** True when version `a` is newer than `b`. */
export const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  return x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] > y[2];
};

/** The installed parts that are not on `version`: a part that is not installed is not one. */
export function mixed(skill = SKILL, version = VERSION) {
  return PARTS.map(([name, file]) => [name, path.join(skill, file)])
    .filter(([, file]) => existsSync(file))
    .map(([name, file]) => ({ name, version: stampOf(readFileSync(file, "utf8")) }))
    .filter((part) => part.version !== version);
}

/**
 * What is wrong with this install for the project in `folder`, one line each; none when it
 * is whole. A project whose run began on a newer version is named too.
 */
export function versionProblems(folder, skill = SKILL, version = VERSION) {
  const fix = `Install every part from one version: node scripts/install.mjs in a clone of the repository (see the README).`;
  const problems = mixed(skill, version).map(
    (part) => `Mixed install: the scripts are ${version} and ${part.name} is ${part.version ?? "older (it carries no version)"}. ${fix}`,
  );
  const began = pinned(folder);
  if (began && newer(began, version))
    problems.push(
      `Older install: this project's run began on ${began} and the scripts now running are ${version}, so the install was replaced. ${fix}`,
    );
  return problems;
}

/** The version the run in `folder` began on, or null. */
function pinned(folder) {
  try {
    return /^\d+\.\d+\.\d+$/.exec(readFileSync(path.join(folder, PIN), "utf8").trim())?.[0] ?? null;
  } catch {
    return null;
  }
}

/** Keeps the running version with the project, unless a newer one is already kept. Never throws. */
export function pin(folder, version = VERSION) {
  try {
    const began = pinned(folder);
    if (began && !newer(version, began)) return;
    mkdirSync(path.join(folder, ".pomeranian"), { recursive: true });
    writeFileSync(path.join(folder, PIN), `${version}\n`);
  } catch {
    // A folder that cannot be written keeps no pin: the run goes on.
  }
}

/**
 * The first thing a run's command says: the version, then anything wrong with the install.
 * Returns false when the run must stop, having said why and how to put it right.
 */
export function startCheck(folder, log = console.log) {
  log(`pomeranian ${VERSION}`);
  const problems = versionProblems(folder);
  for (const problem of problems) log(problem);
  if (problems.length) return false;
  pin(folder);
  return true;
}
