#!/usr/bin/env node
// pomeranian: plug a new tool into the registry (assets/tools.json), checked before it lands.
//
//   node tool-intake.mjs --unclassified            installed skills neither in the registry nor excluded
//   node tool-intake.mjs <entry.json> [--add]      check an entry; --add writes it in
//   node tool-intake.mjs --exclude <id> "<why>"    record an installed tool as not conducted, with why
//
// An entry is one tool in the registry's shape (`route.mjs --tool <id>` shows one): its role,
// stage, part, the signals that call it (`when`) or a parent that names it (`with`, a section's
// `tool`), the UX principles it serves, the artifacts it takes and gives, its proof, and its
// tree of commands and sections. The check is the tests' own (measure/registry.mjs): an entry
// that leaves a tool unreachable, an artifact without a maker or a principle unserved is refused.
// Exit 0, 1 when the entry has problems, 2 on a usage error.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registryProblems, routeSample } from "./measure/registry.mjs";
import { REGISTRY, REGISTRY_FILE, registryTool, toolCard, toolDirs } from "./measure/routing.mjs";

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/tools.json");
const OWN = new Set(["pomeranian", "pomeranian-review"]);
const USAGE = 'usage: tool-intake.mjs --unclassified | <entry.json> [--add] | --exclude <id> "<why>"';

const save = (file) => writeFileSync(FILE, `${JSON.stringify(file, null, 2)}\n`);

// A skill's own one-line description, from its SKILL.md front matter.
const describe = (dir, name) =>
  readFileSync(path.join(dir, name, "SKILL.md"), "utf8")
    .match(/^description:\s*(.+)$/m)?.[1]
    .slice(0, 140) ?? "";

/** Installed skills the registry neither conducts nor excludes (what a brainstorm brought in), each with its description. */
function unclassified() {
  const excluded = new Set(REGISTRY_FILE.excluded.map((x) => x.id));
  const installed = toolDirs().flatMap((dir) => {
    try {
      return readdirSync(dir)
        .filter((name) => existsSync(path.join(dir, name, "SKILL.md")))
        .map((name) => `${name}: ${describe(dir, name)}`);
    } catch {
      return [];
    }
  });
  const id = (line) => line.split(":")[0];
  return [...new Set(installed)].filter((line) => !OWN.has(id(line)) && !excluded.has(id(line)) && !registryTool(id(line))).sort();
}

/** Whether some sample brief's routing shows the entry, routed with it in the registry for the check's length. */
function reached(entry) {
  const at = REGISTRY.findIndex((t) => t.id === entry.id);
  const before = at >= 0 ? REGISTRY.splice(at, 1, entry)[0] : (REGISTRY.push(entry), null);
  try {
    return !routeSample().unreached.includes(entry.id);
  } finally {
    if (before) REGISTRY.splice(at, 1, before);
    else REGISTRY.pop();
  }
}

/** The entry checked inside the registry as it would be, by the tests' rules and by routing; its card and its problems. */
function intake(entry, add) {
  const file = { ...REGISTRY_FILE, tools: [...REGISTRY_FILE.tools.filter((t) => t.id !== entry.id), entry] };
  const problems = registryProblems(file).filter((p) => p.startsWith(`${entry.id}`) || p.includes(` ${entry.id}`));
  if (!problems.length && !reached(entry))
    problems.push(`${entry.id}: no sample brief's routing shows it (its part, signals or parent never meet)`);
  if (problems.length) {
    console.log(`intake: ${entry.id} has ${problems.length} problem(s)\n${problems.map((p) => `  ${p}`).join("\n")}`);
    return 1;
  }
  console.log(toolCard(entry));
  if (add) save(file);
  console.log(add ? `intake: ${entry.id} added to assets/tools.json` : `intake: ${entry.id} fits; --add writes it in`);
  return 0;
}

function main(argv) {
  if (argv[0] === "--unclassified") {
    const found = unclassified();
    console.log(found.length ? found.join("\n") : "every installed skill is in the registry or excluded");
    return 0;
  }
  if (argv[0] === "--exclude" && argv[1] && argv[2]) {
    save({ ...REGISTRY_FILE, excluded: [...REGISTRY_FILE.excluded.filter((x) => x.id !== argv[1]), { id: argv[1], why: argv[2] }] });
    console.log(`intake: ${argv[1]} excluded: ${argv[2]}`);
    return 0;
  }
  if (!argv[0] || argv[0].startsWith("-")) {
    console.error(USAGE);
    return 2;
  }
  let entry;
  try {
    entry = JSON.parse(readFileSync(argv[0], "utf8"));
  } catch (error) {
    console.error(`intake: ${argv[0]} cannot be read (${error.message})`);
    return 2;
  }
  return intake(entry, argv.includes("--add"));
}

process.exitCode = main(process.argv.slice(2));
