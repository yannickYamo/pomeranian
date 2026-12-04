#!/usr/bin/env node
// pomeranian: score tool selection against the owner's cases (references/tools.md).
//
//   node selection-eval.mjs <cases.json> <picks.json> [--min 0.8]
//
// The picks file is {caseId: {part: tool}}, written by an agent that read only tools.md
// and each case's context. Per labelled part, the pick (the floor when the part is left
// out) is a hit or a miss. A pick named in the case's `not`, or a part picked with a tool
// when the case neither labels it nor lists it in `open`, is over-selection. Names match
// without case, backticks or a trailing "(...)". Exit 0 when nothing is over-selected and
// the accuracy is at least --min; 1 otherwise; 2 when the input cannot be read.

import { readFileSync } from "node:fs";

const usage = "usage: selection-eval.mjs <cases.json> <picks.json> [--min 0.8]";
const fail = (message) => {
  console.error(`selection-eval: ${message}`);
  process.exit(2);
};

const args = process.argv.slice(2);
let min = 0.8;
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--min") {
    min = Number(args[++i]);
    if (!Number.isFinite(min) || min < 0 || min > 1) fail("--min takes a number from 0 to 1");
  } else if (args[i].startsWith("-")) fail(`unknown flag ${args[i]}\n${usage}`);
  else files.push(args[i]);
}
if (files.length !== 2) fail(usage);

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    fail(`cannot read ${file}: ${error.message}`);
  }
};
const cases = readJson(files[0])?.cases;
const picks = readJson(files[1]);
if (!Array.isArray(cases)) fail(`${files[0]} has no "cases" list`);
if (!picks || typeof picks !== "object" || Array.isArray(picks)) fail(`${files[1]} is not {caseId: {part: tool}}`);

const norm = (name) =>
  String(name)
    .replace(/`/g, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim()
    .toLowerCase();
const FLOOR = "floor";

const known = new Set(cases.map((c) => c.id));
for (const id of Object.keys(picks)) if (!known.has(id)) fail(`picks name an unknown case: ${id}`);

let hits = 0;
let scored = 0;
let over = 0;
for (const c of cases) {
  if (c.proposed) {
    console.log(`-- ${c.id} (proposed, awaiting a label: not scored)`);
    continue;
  }
  const picked = Object.fromEntries(Object.entries(picks[c.id] ?? {}).map(([part, tool]) => [norm(part), tool]));
  const labels = Object.fromEntries(Object.entries(c.labels ?? {}).map(([part, want]) => [norm(part), want]));
  const open = new Set((c.open ?? []).map(norm));
  const not = new Set((c.not ?? []).map(norm));
  const lines = [];
  for (const [part, want] of Object.entries(labels)) {
    const wanted = [want].flat().map(norm);
    const got = picked[part] ?? FLOOR;
    scored++;
    if (wanted.includes(norm(got))) hits++;
    else lines.push(`  miss  ${part}: picked ${got}, labelled ${[want].flat().join(" or ")}`);
  }
  for (const [part, tool] of Object.entries(picked)) {
    if (not.has(norm(tool))) {
      over++;
      lines.push(`  over  ${part}: ${tool} is in the case's not list`);
    } else if (!(part in labels) && !open.has(part) && norm(tool) !== FLOOR) {
      over++;
      lines.push(`  over  ${part}: ${tool}, a part this case does not need`);
    }
  }
  console.log(`${lines.length ? "x" : "ok"} ${c.id}`);
  for (const line of lines) console.log(line);
}

// A pass with nothing in it is not a pass.
if (!scored) fail("no labelled part was scored: the cases need at least one label");
const accuracy = hits / scored;
console.log(`\naccuracy ${accuracy.toFixed(2)} (${hits}/${scored}), minimum ${min}`);
console.log(`over-selection ${over}`);
process.exit(over > 0 || accuracy < min ? 1 : 0);
