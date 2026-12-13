#!/usr/bin/env node
// pomeranian: what a run cost, as one screen, held against a budget.
//
//   node run-cost.mjs <transcript.jsonl> [--budget page|component|<file.json>] [--json]
//
// Reads a session's transcripts (the main one and every agent it started) and prints the
// turns taken, the tokens replayed, the context each turn carried, what the turns were spent
// on, and how many times the measure ran. With --budget each line is held against the
// budget in assets/budgets.json (or a file of the same shape) and the exit code is 1 when
// one is over: the check that a change to this skill made a run cheaper, not only different.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./measure/main.mjs";
import { readLines, sessionFiles } from "./measure/tool-use.mjs";
import { costOf, heldTo, sessionCost } from "./measure/usage.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const k = (n) => (n < 1000 ? String(n) : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n / 1e3)}k`);

function budgetOf(name) {
  if (!name) return null;
  if (name.endsWith(".json")) return JSON.parse(readFileSync(name, "utf8"));
  const all = JSON.parse(readFileSync(path.join(here, "..", "assets", "budgets.json"), "utf8"));
  if (!all[name]) throw new Error(`no budget named ${name}: ${Object.keys(all).join(", ")}`);
  return all[name];
}

function print(cost, held) {
  console.log(`run cost: ${cost.turns} turns across ${cost.agents} agent(s), ${k(cost.replayed)} tokens replayed, ${k(cost.out)} written`);
  console.log(
    `  context carried each turn: mean ${k(cost.meanContext)}, peak ${k(cost.peakContext)}; the measure ran ${cost.measures} time(s)`,
  );
  const rows = Object.entries(cost.spent).sort(([, a], [, b]) => b.tokens - a.tokens);
  for (const [kind, { turns, tokens }] of rows)
    console.log(`  ${kind.padEnd(22)} ${String(turns).padStart(3)} turns  ${k(tokens).padStart(6)}`);
  for (const { name, limit, value, over } of held ?? [])
    console.log(`${over ? "OVER" : "PASS"} ${name}: ${k(value)} against a budget of ${k(limit)}`);
}

function main(argv) {
  const file = argv.find((arg) => arg.endsWith(".jsonl"));
  if (!file) {
    console.error("usage: node run-cost.mjs <transcript.jsonl> [--budget page|component|<file.json>] [--json]");
    return 2;
  }
  const cost = sessionCost(sessionFiles(file).map((f) => costOf(readLines(f))));
  const at = argv.indexOf("--budget");
  const held = at >= 0 ? heldTo(cost, budgetOf(argv[at + 1])) : null;
  if (argv.includes("--json")) console.log(JSON.stringify({ ...cost, held }, null, 1));
  else print(cost, held);
  return held?.some((line) => line.over) ? 1 : 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
