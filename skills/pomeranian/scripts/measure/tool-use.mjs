// pomeranian: what a session's agents actually did, read from their transcripts (never from
// their own report). Used by the run gate (scripts/run-gate.mjs) and scripts/tool-use.mjs.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { lastSteps } from "./review-card.mjs";
import { briefIn, registryTool, route, sameTool } from "./routing.mjs";

const SCRIPTS = [
  "route.mjs",
  "measure.mjs",
  "result-check.mjs",
  "trace.mjs",
  "tune.mjs",
  "impeccable detect",
  "inspect.mjs",
  "lint.mjs",
  "draw.mjs",
  "look.mjs",
  "style.mjs",
];

const parsed = (line) => {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
};

/** The ids of tool calls whose result came back as an error: a failed call proves nothing. */
const failedCalls = (entries) =>
  new Set(
    entries.flatMap((entry) =>
      (entry.message?.content ?? []).filter((part) => part?.type === "tool_result" && part.is_error).map((part) => part.tool_use_id),
    ),
  );

/** The tool calls of a transcript that did not fail. */
function* toolUses(lines) {
  const entries = [...lines]
    .filter((line) => line.includes('"tool_'))
    .map(parsed)
    .filter(Boolean);
  const failed = failedCalls(entries);
  for (const entry of entries)
    for (const part of entry.message?.content ?? []) if (part?.type === "tool_use" && !failed.has(part.id)) yield part;
}

/**
 * The skills loaded, each as its name and, with a command, "name command": the Skill tool
 * (its args' first word is the command), a SKILL.md read, or a section file read (in its references
 * folder or at its root) as "name file".
 */
export function skillsUsed(lines) {
  const used = new Set();
  for (const part of toolUses(lines)) {
    if (part.name === "Skill" && part.input?.skill) {
      const name = String(part.input.skill).split(":").pop();
      used.add(name);
      const command = String(part.input.args ?? "")
        .trim()
        .split(/\s+/)[0];
      if (command) used.add(`${name} ${command.replace(/^\//, "")}`);
    }
    const file = part.name === "Read" ? String(part.input?.file_path ?? "") : "";
    const skill = file.match(/\/([^/]+)\/SKILL\.md$/);
    if (skill) used.add(skill[1]);
    // A section file read, in its references folder or at the skill's root (transitions-dev's families).
    const ref = file.match(/\/skills\/([^/]+)\/(?:references?\/)?([\w-]+)\.md$/);
    // A way's file is its command read (improve-animations/REVIEW.md is "improve-animations review").
    if (ref && ref[2] !== "SKILL") used.add(ref[1]).add(`${ref[1]} ${ref[2]}`).add(`${ref[1]} ${ref[2].toLowerCase()}`);
  }
  return used;
}

/** Every transcript of the session a transcript belongs to: the main one and each subagent's. */
export function sessionFiles(file) {
  const inSub = path.basename(path.dirname(file)) === "subagents";
  const main = inSub
    ? path.join(path.dirname(path.dirname(path.dirname(file))), `${path.basename(path.dirname(path.dirname(file)))}.jsonl`)
    : file;
  const dir = main.replace(/\.jsonl$/, "/subagents");
  const files = [main];
  try {
    files.push(
      ...readdirSync(dir)
        .filter((f) => f.endsWith(".jsonl"))
        .map((f) => path.join(dir, f)),
    );
  } catch {
    // no subagents
  }
  return files.filter((f) => existsSync(f));
}

/** One transcript's tool use: skills with their commands, agents, scripts, tokens. */
export function toolUse(lines) {
  const skills = {};
  const agents = {};
  const scripts = {};
  let calls = 0;
  for (const part of toolUses(lines)) {
    calls++;
    if (part.name === "Skill") {
      const key = `${String(part.input?.skill).split(":").pop()} ${
        String(part.input?.args ?? "")
          .trim()
          .split(/\s+/)[0]
      }`.trim();
      skills[key] = (skills[key] ?? 0) + 1;
    }
    if (part.name === "Agent" || part.name === "Task") {
      const kind = String(part.input?.subagent_type ?? "general-purpose");
      agents[kind] = (agents[kind] ?? 0) + 1;
    }
    if (part.name === "Bash") for (const s of SCRIPTS) if (String(part.input?.command).includes(s)) scripts[s] = (scripts[s] ?? 0) + 1;
  }
  const seen = new Set();
  const tokens = { input: 0, output: 0, cache_read: 0, cache_write: 0 };
  const models = new Set();
  for (const line of lines) {
    if (!line.includes('"usage"')) continue;
    let m;
    try {
      m = JSON.parse(line).message;
    } catch {
      continue;
    }
    if (!m?.usage || seen.has(m.id)) continue;
    seen.add(m.id);
    if (m.model) models.add(m.model);
    tokens.input += m.usage.input_tokens ?? 0;
    tokens.output += m.usage.output_tokens ?? 0;
    tokens.cache_read += m.usage.cache_read_input_tokens ?? 0;
    tokens.cache_write += m.usage.cache_creation_input_tokens ?? 0;
  }
  const used = [...skillsUsed(lines)];
  return {
    calls,
    skills,
    read: used.filter((s) => !s.includes(" ")),
    // Each part of a skill used: a command it ran or a section file it read ("transitions-dev 10-success-check").
    parts: used.filter((s) => s.includes(" ")),
    agents,
    scripts,
    tokens,
    models: [...models],
  };
}

// The skill each review step is done by (skills/pomeranian-review/references/full-pass.md).
const STEP_SKILL = {
  layout: ["impeccable layout"],
  type: ["impeccable typeset"],
  critique: ["impeccable critique"],
  polish: ["impeccable polish"],
  finish: ["make-interfaces-feel-better"],
  motion: ["improve-animations review"],
};

/**
 * What a result's ledger and review trace say ran, each with the proof it needs: an installed
 * skill its load, a registry tool (assets/tools.json) its proof, any other name to be named right.
 */
// A section file's name as the evidence records it: "references/type.md" is "type".
const stem = (file) => path.basename(file.trim(), ".md");

/**
 * The sections the routing applies now to each installed skill that ran, from the brief beside
 * the result: each is proven by a read of any one of its files ("design-taste-frontend type").
 * A section that hands to another tool is that tool's to prove.
 */
function sectionClaims(result, resultFile, installed) {
  // The result is kept in the project's .pomeranian: the brief is the project's, wherever it keeps it.
  const brief = briefIn(path.dirname(path.dirname(path.resolve(resultFile))));
  if (!brief) return [];
  const ran = (result.tools ?? []).filter((t) => t.ran);
  return route(readFileSync(brief, "utf8")).tools.flatMap((row) => {
    const card = registryTool(row.tool);
    if (!card || !installed(card.id) || !ran.some((t) => sameTool(t.tool, { tool: card.id, label: card.label }))) return [];
    return (row.sections ?? []).flatMap((name) => {
      const section = card.sections?.find((x) => name.startsWith(x.name));
      const files =
        section && !section.tool
          ? String(section.at ?? "")
              .split(",")
              // A section in the skill's own file is read when the skill is loaded: the skill's claim covers it.
              .filter((f) => f.trim().endsWith(".md") && f.trim() !== "SKILL.md")
          : [];
      return files.length
        ? [
            {
              skill: `${card.id} ${stem(files[0])}`,
              why: `routed section ${section.name}`,
              anyOf: files.map((f) => `${card.id} ${stem(f)}`),
            },
          ]
        : [];
    });
  });
}

export function claimed(result, resultFile, installed) {
  const need = [];
  for (const t of result.tools ?? []) {
    if (!t.ran) continue;
    const name = String(t.tool);
    const entry = registryTool(name);
    const card = entry ?? null;
    for (const cmd of t.commands ?? []) {
      const def = card?.commands?.find((m) => m.name === cmd);
      const id = card?.id ?? name;
      need.push({ skill: `${id} ${cmd}`, why: `the ledger, ${id}'s command`, ...(def?.proof && { proof: def.proof }) });
    }
    const why = `the ledger${t.moment ? `, for "${t.moment}"` : ""}`;
    if (installed(name)) need.push({ skill: name, why });
    else if (entry) need.push({ skill: entry.id, why: `${why}, ${entry.part}`, proof: entry.proof });
    if (entry) {
      // The tools always used with it: a skill loaded, any other tool shown by its proof.
      for (const k of entry.with ?? []) {
        const mate = registryTool(k);
        if (installed(k)) need.push({ skill: k, why: `always with ${entry.label}` });
        else if (mate && mate.kind !== "skill") need.push({ skill: mate.id, why: `always with ${entry.label}`, proof: mate.proof });
      }
    } else if (!installed(name))
      need.push({ skill: name, why: "the ledger: neither an installed skill nor in assets/tools.json", unknown: true });
  }
  const review = result.receipts?.review;
  if (review) {
    const trace = path.resolve(path.dirname(resultFile), "..", review);
    for (const [step, data] of lastSteps(existsSync(trace) ? trace : path.resolve(review))) {
      // A step may be skipped only when its tool is not installed: then it needs nothing.
      if (!STEP_SKILL[step]) continue;
      const skills = [...STEP_SKILL[step]];
      if (step === "critique" && /taste/i.test(String(data.tool))) skills.push("design-taste-frontend");
      for (const s of skills) if (installed(s.split(" ")[0])) need.push({ skill: s, why: `review step ${step}` });
    }
  }
  return [...need, ...sectionClaims(result, resultFile, installed)];
}

const SOURCE = /\.(m?[jt]sx?|css|html|vue|svelte|astro)$/;
const SKIP = new Set(["node_modules", "dist", "build", ".git", ".pomeranian", ".next", ".vite"]);

/** A project's files, source text and declared packages: where a library's use shows. */
export function projectEvidence(root) {
  const files = [];
  let source = "";
  const walk = (dir, depth) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (SKIP.has(e.name)) continue;
      const at = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (depth < 8) walk(at, depth + 1);
      } else {
        files.push(path.relative(root, at));
        if (SOURCE.test(e.name) && source.length < 4_000_000) source += `\n${readFileSync(at, "utf8")}`;
      }
    }
  };
  walk(root, 0);
  return { files, source };
}

/** The session's evidence: skills loaded, tools called by name, shell commands run. */
export function sessionEvidence(lines) {
  const tools = new Set();
  let commands = "";
  for (const part of toolUses(lines)) {
    tools.add(part.name);
    if (part.name === "Bash") commands += `\n${part.input?.command ?? ""}`;
  }
  return { skills: skillsUsed(lines), tools: [...tools], commands };
}

/** Whether the evidence shows a proof: any of its packages imported, tools called, commands, source or files. */
export function proven(proof, ev) {
  // A package counts when the source imports it (import, from, require, dynamic import) or loads it from a CDN.
  const imported = (pkg) => {
    const p = pkg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(
      `(?:\\bfrom\\s*|\\bimport\\s*\\(?\\s*|\\brequire\\s*\\(\\s*)["'\`]${p}(?:["'\`/])|https?://[^"'\\s]*/(?:npm/)?${p}@`,
    ).test(ev.source ?? "");
  };
  // A command counts when it ran, not when it was echoed or commented.
  const ran = (ev.commands ?? "").replace(/\b(echo|printf)\b[^;&|\n]*/g, "").replace(/(^|\s)#[^\n]*/g, "");
  return Boolean(
    (proof.skill && ev.skills?.has(proof.skill)) ||
    proof.packages?.some(imported) ||
    (proof.mcp && ev.tools?.some((t) => t.startsWith("mcp__") && new RegExp(proof.mcp, "i").test(t))) ||
    (proof.command && new RegExp(proof.command, "i").test(ran)) ||
    (proof.source && (ev.source ?? "").includes(proof.source)) ||
    (proof.files && ev.files?.some((f) => new RegExp(proof.files, "i").test(f))),
  );
}

/** The claims nothing in the session or the project made true. `ev` is the evidence, or the set of skills loaded. */
export function unrun(need, ev) {
  const e = ev instanceof Set ? { skills: ev } : ev;
  const met = (n) => (n.anyOf ? n.anyOf.some((s) => e.skills.has(s)) : n.proof ? proven(n.proof, e) : e.skills.has(n.skill));
  return need.filter((n) => n.unknown || !met(n));
}

export function readLines(file) {
  return readFileSync(file, "utf8").split("\n");
}

/** Each claim of a result checked against the session and its project: [{skill, why, proven}]. */
export function proofOf(result, resultFile, lines, installed) {
  const need = claimed(result, resultFile, installed);
  const ev = { ...sessionEvidence(lines), ...projectEvidence(path.dirname(path.dirname(resultFile))) };
  const missing = new Set(unrun(need, ev));
  return need.map((n) => ({ skill: n.skill, why: n.why, proven: !missing.has(n) }));
}
