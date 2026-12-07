#!/usr/bin/env node
// pomeranian: which design tools this brief calls, the part each serves and why.
//
//   node route.mjs <BRIEF.md> [--json]
//
// Reads the filled brief's Register, Job, World, Delight moment and Needs lines (labels with or
// without bold), and prints every tool the context routes (references/tools.md),
// each with its part and the reason. A tool is installed when <dir>/<name>/SKILL.md exists in
// $POMERANIAN_TOOLS_DIR (folders joined by the path delimiter), else in ~/.claude/skills,
// ~/.codex/skills or a skills folder under ~/.claude/plugins; one that is not is listed as
// "not installed", never an error. Every routed, installed tool runs on its unattended path,
// and the result's `tools` ledger records it; result-check.mjs --brief holds the ledger to
// this list. Without a filled Needs line the needs are guessed from the brief's words, said
// in the output and as "guessed": true in --json. Exit 0, or 2 when the brief cannot be read.

import { readFileSync } from "node:fs";
import { route } from "./measure/routing.mjs";

const USAGE = "usage: route.mjs <BRIEF.md> [--json]";

function main(argv) {
  const json = argv.includes("--json");
  const rest = argv.filter((arg) => arg !== "--json");
  if (rest.length !== 1 || rest[0].startsWith("-")) {
    console.error(USAGE);
    return 2;
  }
  let text;
  try {
    text = readFileSync(rest[0], "utf8");
  } catch (error) {
    console.error(`route: ${rest[0]} cannot be read (${error.message})`);
    return 2;
  }
  const routing = route(text);
  if (json) {
    console.log(JSON.stringify(routing, null, 2));
    return 0;
  }
  const missing = routing.tools.filter((t) => !t.installed).length;
  console.log(`route: ${routing.surface}, job ${routing.job}; ${routing.tools.length} tools routed, ${missing} not installed`);
  const width = Math.max(...routing.tools.map((t) => t.tool.length), 4);
  const partWidth = Math.max(...routing.tools.map((t) => t.part.length), 4);
  for (const t of routing.tools)
    console.log(`  ${t.part.padEnd(partWidth)}  ${t.tool.padEnd(width)}  ${t.installed ? "" : "not installed: "}${t.why}`);
  if (routing.surface === "unknown") console.log("  (the brief's Register is not filled: read as an app screen)");
  if (routing.guessed) console.log("  (needs guessed from the brief's words; fill the Needs line)");
  return 0;
}

process.exitCode = main(process.argv.slice(2));
