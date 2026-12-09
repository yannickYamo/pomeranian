#!/usr/bin/env node
// pomeranian: what a session's agents did, read from their transcripts, as one screen.
//
// Usage: tool-use.mjs <transcript.jsonl> [--json]
// Any transcript of the session works: its main transcript and every subagent's are read.
// The run gate writes the same record to .pomeranian/tool-use.json at each stop.

import { readLines, sessionFiles, toolUse } from "./measure/tool-use.mjs";

const [file, flag] = process.argv.slice(2);
if (!file) {
  console.error("usage: tool-use.mjs <transcript.jsonl> [--json]");
  process.exit(2);
}
const agents = sessionFiles(file).map((f) => ({ transcript: f, ...toolUse(readLines(f)) }));
if (flag === "--json") {
  console.log(JSON.stringify({ agents }, null, 1));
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
    console.log(`  agents: ${list(a.agents)}`);
    console.log(`  scripts: ${list(a.scripts)}`);
  }
}
