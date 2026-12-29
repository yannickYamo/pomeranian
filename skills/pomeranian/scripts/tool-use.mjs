#!/usr/bin/env node
// pomeranian: what a session's agents did, read from their transcripts, as one screen.
//
// Usage: tool-use.mjs <transcript.jsonl> [--json] [--result .pomeranian/result.json]
// With --result, each tool, command and review step the result claims is shown proven (✓) or not (✗).
// Any transcript of the session works: its main transcript and every subagent's are read.
// The run gate writes the same record to .pomeranian/tool-use.json at each stop.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { installedSkill, toolDirs } from "./measure/routing.mjs";
import { proofOf, readLines, sessionFiles, toolUse } from "./measure/tool-use.mjs";

const args = process.argv.slice(2);
const file = args.find((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--result");
const flag = args.includes("--json") ? "--json" : "";
if (!file) {
  console.error("usage: tool-use.mjs <transcript.jsonl> [--result <result.json>] [--json]");
  process.exit(2);
}
const files = sessionFiles(file);
const agents = files.map((f) => ({ transcript: f, ...toolUse(readLines(f)) }));
const at = process.argv.indexOf("--result");
const resultAt = at > 0 ? path.resolve(process.argv[at + 1]) : null;
const dirs = toolDirs();
const proof =
  resultAt && existsSync(resultAt)
    ? proofOf(JSON.parse(readFileSync(resultAt, "utf8")), resultAt, files.flatMap(readLines), (tool) => installedSkill(tool, dirs))
    : null;
if (flag === "--json") {
  console.log(JSON.stringify({ proof, agents }, null, 1));
} else {
  const list = (o) =>
    Object.entries(o)
      .map(([k, v]) => (v > 1 ? `${k} ×${v}` : k))
      .join(", ") || "none";
  for (const a of agents.filter((x) => x.calls)) {
    const t = a.tokens;
    console.log(
      `${a.transcript.split("/").pop()}  ${a.calls} calls, ${Math.round((t.input + t.cache_read + t.cache_write) / 1000)}k in, ${Math.round(t.output / 1000)}k out (${a.models.join(", ")})`,
    );
    console.log(`  skills: ${list(a.skills)}`);
    console.log(`  SKILL.md read: ${a.read.join(", ") || "none"}`);
    console.log(`  parts used (commands, section files): ${a.parts.join(", ") || "none"}`);
    console.log(`  agents: ${list(a.agents)}`);
    console.log(`  scripts: ${list(a.scripts)}`);
  }
}
if (proof && flag !== "--json") {
  console.log(`claims: ${proof.filter((p) => p.proven).length} of ${proof.length} proven`);
  for (const p of proof) console.log(`  ${p.proven ? "✓" : "✗"} ${p.skill} (${p.why})`);
  // Where the plugin's hook does not run, a caller treats exit 1 as not done.
  if (proof.some((p) => !p.proven)) process.exitCode = 1;
}
