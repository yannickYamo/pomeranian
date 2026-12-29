// What a session did with its design lead, read from its own record: whether the lead was given
// the whole assignment, or only asked to plan, critique or polish, and whether that came before
// the work it was meant to shape. Read by the start gate, the hand-over and the stop hook.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { registryTool } from "./routing.mjs";

// A call that asks only for a plan or a direction: the build stays the caller's own.
const PLANNING = /\bshape\b|\bdirection only\b|\bno code\b|\bplan only\b/i;
// A call that reads finished work.
const CRITIQUE = /^\s*(review|detect)\b|\b(critique|audit)\b/i;
// A call that refines one aspect of work already built.
const REFINEMENT =
  /^\s*(polish|layout|typeset|colou?ri[sz]e|bolder|quieter|distill|clarify|harden|optimi[sz]e|adapt|animate|delight|overdrive)\b/i;
// A shell command that writes a front-end file.
const SHELL_WRITE =
  /(>\s*["']?[^\s"'|;&<>]+\.(html?|css|jsx?|tsx?|vue|svelte)\b|\bsed\s+-i\b|\bperl\s+-p?i\b|open\([^)]*\.(html?|css|jsx?|tsx?)[^)]*['"]w['"])/i;

// The tool each lead agent runs (agents/pomeranian-lead-*.md).
const LEAD_TOOLS = { impeccable: "impeccable", taste: "design-taste-frontend" };

/** The kind of a design-lead call, from the words it was given. */
export function kindOf(args) {
  const words = String(args ?? "");
  if (CRITIQUE.test(words)) return "critique";
  if (REFINEMENT.test(words)) return "refinement";
  if (PLANNING.test(words)) return "planning";
  return "commission";
}

/** True when `skill` (a Skill tool name, "plugin:name" or bare) is a direction-stage tool: a design lead. */
export const isLead = (skill) =>
  registryTool(
    String(skill ?? "")
      .split(":")
      .pop(),
  )?.stage === "direction";

/** True when a tool call changes the product: a front-end file written or edited, the run's own notes left out. */
export function changesProduct(name, input = {}) {
  if (name === "Write" || name === "Edit" || name === "MultiEdit") {
    const file = String(input.file_path ?? "");
    return !/[\\/]\.(pomeranian|impeccable)[\\/]|[\\/]node_modules[\\/]|\.(md|txt|json)$/i.test(file) && file !== "";
  }
  return name === "Bash" && SHELL_WRITE.test(String(input.command ?? "")) && !/\.pomeranian\//.test(String(input.command ?? ""));
}

/** The tool calls in transcript lines, each with its time (or its place) and side (main or an agent). */
export function callsOf(lines, side = "main") {
  const calls = [];
  lines.forEach((line, index) => {
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      return;
    }
    const content = record.message?.content;
    if (!Array.isArray(content)) return;
    for (const part of content)
      if (part.type === "tool_use")
        calls.push({ id: part.id, at: record.timestamp ?? String(index).padStart(9, "0"), side, name: part.name, input: part.input ?? {} });
  });
  return calls;
}

/** The session's calls in time order: its own transcript and those of the agents it started, each once. */
export function sessionCalls(transcript) {
  if (!transcript || !existsSync(transcript)) return null;
  const read = (file) => readFileSync(file, "utf8").split("\n");
  const calls = callsOf(read(transcript));
  const agents = path.join(transcript.replace(/\.jsonl$/, ""), "subagents");
  if (existsSync(agents))
    for (const file of readdirSync(agents).filter((name) => name.endsWith(".jsonl")))
      calls.push(...callsOf(read(path.join(agents, file)), "agent"));
  const seen = new Set();
  return calls.filter((call) => !seen.has(call.id) && seen.add(call.id)).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
}

/**
 * The design lead's part in a session: the strongest kind of lead call it made ("commission",
 * then "planning", "refinement", "critique", or "none"), which lead, and whether the product
 * changed after the commission (a commission after the last change shaped nothing).
 */
export function commissionOf(calls) {
  const leads = calls.flatMap((call) => {
    if (call.name === "Skill" && isLead(call.input.skill)) return [{ ...call, kind: kindOf(call.input.args) }];
    // A lead agent runs its tool as its whole method: starting it is the commission.
    const agent = String(call.input.subagent_type ?? "").match(/pomeranian-lead-(\w+)$/)?.[1];
    if ((call.name === "Agent" || call.name === "Task") && agent)
      return [{ ...call, input: { skill: LEAD_TOOLS[agent] ?? agent, args: call.input.prompt }, kind: "commission" }];
    return [];
  });
  const commission = leads.find((call) => call.kind === "commission");
  const lastChange = calls.findLast((call) => changesProduct(call.name, call.input));
  const order = ["planning", "refinement", "critique"];
  const kind = commission ? "commission" : (order.find((k) => leads.some((call) => call.kind === k)) ?? "none");
  const lead = (commission ?? leads[0])?.input.skill?.split(":").pop() ?? null;
  const shaped = Boolean(commission && lastChange && lastChange.at > commission.at);
  return {
    kind,
    lead,
    shaped,
    calls: leads.map(({ at, side, kind: k, input }) => ({ at, side, kind: k, skill: input.skill, args: input.args ?? "" })),
  };
}

/**
 * One line for the hand-over, and whether it is a gap, from `commissionOf`'s answer (null: no
 * record was found). Without a record, `routed` (what the routing of the lead left on disk)
 * tells a lead that was briefed from one that was never routed.
 */
export function commissionLine(found, scope = "redesign", routed = null) {
  if (scope === "fix") return { line: "a fix, not a redesign: no design lead was needed", gap: false };
  if (!found)
    return {
      line: routed?.lead
        ? `${routed.lead} was routed and briefed (${String(routed.at).slice(0, 16).replace("T", " ")} UTC); the session's record was not found, so whether it built the look is unverified`
        : "no design lead was routed, and the session's record was not found: whether one was commissioned is unverified",
      gap: true,
      unverified: true,
    };
  const { kind, lead, shaped } = found;
  if (kind === "commission" && shaped) return { line: `${lead} was given the whole assignment, before the build it shaped`, gap: false };
  if (kind === "commission") return { line: `${lead} was commissioned after the last change to the product: it shaped nothing`, gap: true };
  const lines = {
    planning: `${lead} was asked only to plan: the build is the builder's own`,
    refinement: `${lead} only refined parts of the builder's own design`,
    critique: `${lead} only critiqued the result: the look is the builder's own`,
    none: "no design lead was commissioned: the look is the builder's own",
  };
  return { line: lines[kind], gap: true };
}

/** The newest transcript of a session run in `cwd`, where Claude Code keeps it, or null. */
export function sessionRecord(cwd, env = process.env) {
  const home = env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), ".claude");
  const dir = path.join(home, "projects", path.resolve(cwd).replace(/[^a-zA-Z0-9]/g, "-"));
  if (!existsSync(dir)) return null;
  const newest = readdirSync(dir)
    .filter((name) => name.endsWith(".jsonl"))
    .map((name) => path.join(dir, name))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  return newest ?? null;
}
