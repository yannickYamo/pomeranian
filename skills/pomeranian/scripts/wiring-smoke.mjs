#!/usr/bin/env node
// pomeranian: the wiring smoke eval. One small brief, built headless with the plugin loaded,
// passes when the transcripts show the review's tools loaded as skills (not their scripts
// alone), the result checks against the brief, and the run gate proved every tool it claims. Run it on every change to the wiring,
// before any full build; it costs a few dollars on a small model, capped by --budget.
//
// Usage: wiring-smoke.mjs [--model sonnet] [--budget 5] [--dir <scratch>]

import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readLines, sessionFiles, skillsUsed, toolUse } from "./measure/tool-use.mjs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const plugin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const dir = arg("dir", mkdtempSync(path.join(os.tmpdir(), "pomeranian-smoke-")));
mkdirSync(path.join(dir, ".pomeranian"), { recursive: true });

// The skills a public page's review must load (skills/pomeranian-review/references/full-pass.md).
export const REQUIRED = [
  "impeccable layout",
  "impeccable typeset",
  "impeccable critique",
  "impeccable polish",
  "design-taste-frontend",
  "make-interfaces-feel-better",
];

const BRIEF = `# Brief: Lantern Hall

- customer: people in a small town deciding whether tonight's open-mic is worth going to
- job: see tonight's line-up and start time, then reserve a free seat
- surface: public page, new
- scope: one first screen only (the hero with the line-up and the reserve action), static HTML and CSS in index.html
- direction: warm, hand-lettered poster world; the signature is the poster itself
`;
writeFileSync(path.join(dir, ".pomeranian/brief.md"), BRIEF);

const session = randomUUID();
const prompt = [
  "Build the brief in .pomeranian/brief.md with the pomeranian agent (pomeranian:pomeranian).",
  "Keep it to the one screen it scopes: no framework, index.html served by `npx serve`.",
  "Run the whole path, the end-of-build review included, and finish with the result check.",
].join(" ");
console.error(`smoke: ${dir} (session ${session})`);
const run = spawnSync(
  "claude",
  [
    "-p",
    "--model",
    arg("model", "sonnet"),
    "--plugin-dir",
    plugin,
    "--session-id",
    session,
    "--max-budget-usd",
    arg("budget", "5"),
    "--permission-mode",
    "acceptEdits",
    "--allowedTools",
    "Bash Read Write Edit Glob Grep Agent Skill ToolSearch",
    "--output-format",
    "json",
    prompt,
  ],
  { cwd: dir, encoding: "utf8", timeout: 3_600_000 },
);
let cost = null;
try {
  cost = JSON.parse(run.stdout).total_cost_usd;
} catch {
  // a run cut off by its budget still leaves its transcripts
}

const main = path.join(os.homedir(), ".claude/projects", dir.replace(/[^a-zA-Z0-9]/g, "-"), `${session}.jsonl`);
if (!existsSync(main)) {
  console.log(`smoke: FAIL, no transcript at ${main}\n${run.stderr?.slice(0, 500) ?? ""}`);
  process.exit(1);
}
const files = sessionFiles(main);
const used = skillsUsed(files.flatMap(readLines));
const missing = REQUIRED.filter((s) => !used.has(s));

/** Why the run's own record fails: its result does not check, or the gate did not prove its tools. */
function recordProblems() {
  const result = path.join(dir, ".pomeranian/result.json");
  if (!existsSync(result)) return ["no .pomeranian/result.json"];
  const brief = path.join(dir, ".pomeranian/brief.md");
  const checked = spawnSync(
    "node",
    [path.join(path.dirname(fileURLToPath(import.meta.url)), "result-check.mjs"), result, "--brief", brief],
    {
      cwd: dir,
      encoding: "utf8",
    },
  );
  const found = checked.status === 0 ? [] : [`result-check: ${checked.stdout.trim().split("\n").slice(0, 4).join("; ")}`];
  const gate = path.join(dir, ".pomeranian/tool-use.json");
  const proof = existsSync(gate) ? JSON.parse(readFileSync(gate, "utf8")) : null;
  if (!proof?.proof) found.push("the run gate wrote no proof in .pomeranian/tool-use.json (is the plugin's hook loaded?)");
  else if (proof.released_unproven) found.push("the run gate released the stop unproven");
  else found.push(...proof.proof.filter((p) => !p.proven).map((p) => `unproven: ${p.skill}`));
  return found;
}
const problems = recordProblems();
const agents = files.map((f) => toolUse(readLines(f)));
const tokens = agents.reduce((n, a) => n + a.tokens.input + a.tokens.cache_read + a.tokens.cache_write + a.tokens.output, 0);
console.log(
  `smoke: ${missing.length || problems.length ? "FAIL" : "pass"}  cost $${cost ?? "?"}, ${Math.round(tokens / 1000)}k tokens, ${files.length} transcripts`,
);
console.log(`  loaded: ${[...used].sort().join(", ")}`);
if (missing.length) console.log(`  never loaded: ${missing.join(", ")}`);
for (const p of problems) console.log(`  ${p}`);
process.exit(missing.length || problems.length ? 1 : 0);
