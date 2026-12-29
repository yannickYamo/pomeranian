// The registry's own rules (assets/tools.json), one list for the tests and for a tool being
// plugged in (scripts/tool-intake.mjs): every field known, every signal, principle and artifact
// defined, every tool reachable, every artifact a tool takes made by some other.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIELDS, REGISTRY, ROLES, route, signal as signalHolds, STAGES, TABLE } from "./routing.mjs";

const REFS = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../references");
export const PROOFS = ["skill", "packages", "mcp", "command", "source", "files"];
const REQUIRED = ["id", "label", "role", "stage", "part", "kind", "practice", "not", "install", "ux", "proof"];
const KINDS = ["command", "skill", "reference", "component", "script", "asset"];
const BRANCH = ["name", "kind", "role", "stage", "when", "unless", "if", "practice", "action", "at", "tool", "proof", "input", "file"];

/** Problems with one entry against the registry's vocabularies (`file` is the whole registry). */
function entryProblems(t, file, ids) {
  const signals = new Set(file.signals.map((s) => s.id));
  const principles = new Set(file.principles.map((p) => p.id));
  const artifacts = new Set(file.artifacts.map((a) => a.id));
  const at = (what) => `${t.id}: ${what}`;
  // A signal is the registry's, or several joined by + that must all hold.
  const known = (w) => w.split("+").every((part) => signals.has(part.replace(/^!/, "")));
  const found = [
    ...Object.keys(t)
      .filter((k) => !FIELDS.includes(k))
      .map((k) => at(`unknown field ${k}`)),
    ...REQUIRED.filter((k) => !String(t[k] ?? "").trim()).map((k) => at(`no ${k}`)),
    ...(ROLES.includes(t.role) ? [] : [at(`role ${t.role}`)]),
    ...(STAGES.includes(t.stage) ? [] : [at(`stage ${t.stage}`)]),
    ...(existsSync(path.join(REFS, t.ux ?? "")) ? [] : [at(`references/${t.ux} does not exist`)]),
    ...Object.keys(t.proof ?? {})
      .filter((k) => !PROOFS.includes(k))
      .map((k) => at(`proof ${k}`)),
    ...(t.serves?.length ? [] : [at("serves no UX principle")]),
    ...(t.serves ?? []).filter((p) => !principles.has(p)).map((p) => at(`unknown principle ${p}`)),
    ...[...(t.takes ?? []), ...(t.gives ?? [])].filter((a) => !artifacts.has(a)).map((a) => at(`unknown artifact ${a}`)),
    ...(t.gives?.length ? [] : [at("gives nothing")]),
    ...(t.with ?? []).filter((id) => !ids.has(id)).map((id) => at(`with unknown tool ${id}`)),
    // A clash names a tool that exists, never itself, and says what to do about it.
    ...(t.clashes ?? []).filter((c) => !ids.has(c.tool) || c.tool === t.id).map((c) => at(`clashes with unknown tool ${c.tool}`)),
    ...(t.clashes ?? [])
      .filter((c) => String(c.why ?? "").split(/\s+/).length < 8)
      .map((c) => at(`its clash with ${c.tool} does not say what to do`)),
    // A card an agent can act on says more than the tool's name.
    ...(String(t.practice ?? "").split(/\s+/).length < 8 ? [at("its practice is too thin to act on (under 8 words)")] : []),
  ];
  // Each branch of the tree is called by signals or by a condition the agent judges.
  for (const x of [...(t.commands ?? []), ...(t.sections ?? [])]) {
    const name = at(x.name);
    if (!x.when?.length && !x.if) found.push(`${name}: neither when nor if`);
    for (const w of [...(x.when ?? []), ...(x.unless ?? [])]) if (!known(w)) found.push(`${name}: unknown signal ${w}`);
    if (x.tool && !ids.has(x.tool)) found.push(`${name}: unknown tool ${x.tool}`);
    if (x.kind && !KINDS.includes(x.kind)) found.push(`${name}: kind ${x.kind}`);
    if (x.stage && !STAGES.includes(x.stage)) found.push(`${name}: stage ${x.stage}`);
    for (const k of Object.keys(x)) if (!BRANCH.includes(k)) found.push(`${name}: unknown field ${k}`);
    if (!(x.practice ?? x.action)) found.push(`${name}: no practice or action`);
  }
  // Two branches of one name are the same step in two layouts of the tool: each says the file its layout has.
  for (const list of [t.commands ?? [], t.sections ?? []])
    for (const x of list)
      if (!x.file && list.filter((y) => y.name === x.name).length > 1)
        found.push(`${at(x.name)}: named twice, and one names no file to tell its layout by`);
  for (const w of t.when ?? []) if (!known(w)) found.push(at(`unknown signal ${w}`));
  return found;
}

/**
 * Every problem with the registry: each entry, unique ids and aliases, a route to every tool
 * (its own signals, or a tool that is always used with it or names it in a section), a maker
 * for every artifact taken, and each principle's anchor in its reference.
 */
export function registryProblems(file) {
  const ids = new Set(file.tools.map((t) => t.id));
  const found = file.tools.flatMap((t) => entryProblems(t, file, ids));
  const seen = new Map();
  for (const t of file.tools)
    for (const name of [t.id, ...(t.aliases ?? [])].map((n) => n.toLowerCase())) {
      if (seen.has(name) && seen.get(name) !== t.id) found.push(`${name} names ${seen.get(name)} and ${t.id}`);
      seen.set(name, t.id);
    }
  const reached = new Set(file.tools.flatMap((t) => [...(t.with ?? []), ...(t.sections ?? []).map((x) => x.tool)]));
  for (const t of file.tools) if (!t.when?.length && !reached.has(t.id)) found.push(`${t.id}: no route to it (no when, no parent)`);
  const made = new Set([...file.tools.flatMap((t) => t.gives ?? []), ...file.artifacts.filter((a) => a.from).map((a) => a.id)]);
  for (const t of file.tools) for (const a of t.takes ?? []) if (!made.has(a)) found.push(`${t.id}: takes ${a}, which nothing makes`);
  for (const p of file.principles) {
    const ref = path.join(REFS, p.ref);
    if (!existsSync(ref) || !readFileSync(ref, "utf8").includes(p.anchor)) found.push(`principle ${p.id}: "${p.anchor}" not in ${p.ref}`);
    if (!file.tools.some((t) => t.serves?.includes(p.id))) found.push(`principle ${p.id}: no tool serves it`);
  }
  return found;
}

/** One brief per register, need (alone, and all together), reference case and delight: the routing's sample. */
export function sampleBriefs() {
  const needs = ["picture", "motion", "gestures", "forms", "charts", "dialogs or tables", "live figures", "a model", "a scroll story"];
  const more = ["a product demo", "existing product", "a film", "an explainer", "a native app", "first run", "none"];
  const briefs = [];
  for (const register of ["showcase", "public page", "visited", "worked in all day"])
    for (const need of [...needs, ...more, needs.join(", "), `existing product, ${needs.join(", ")}`])
      for (const reference of ["none", "https://example.com (match its look)"])
        for (const delight of ["it lands", ""])
          briefs.push(
            `- **Register:** ${register}\n- **Job:** see it\n${delight && `- **Delight moment:** ${delight}\n`}- **Needs:** ${need}\n- **Reference:** ${reference}\n`,
          );
  return briefs;
}

/** A skills folder where every registry skill is installed: routing judged apart from one machine. */
export function allInstalled() {
  const dir = mkdtempSync(path.join(tmpdir(), "pomeranian-skills-"));
  // A sample for one judgement: gone when the command ends.
  process.once("exit", () => rmSync(dir, { recursive: true, force: true }));
  for (const t of REGISTRY.filter((x) => x.kind === "skill")) {
    mkdirSync(path.join(dir, t.id), { recursive: true });
    writeFileSync(path.join(dir, t.id, "SKILL.md"), `---\nname: ${t.id}\n---\n`);
  }
  return dir;
}

/**
 * What the sample briefs' routings show: the tools they reach (rows, options, and every tool a
 * row's or an option's tree reaches), and each time the routing table routes a registry tool
 * whose own signals do not hold, so the card would state triggers the routing does not follow.
 */
export function routeSample(dirs = [allInstalled()]) {
  const reached = new Set();
  const disagree = new Set();
  for (const brief of sampleBriefs()) {
    const routing = route(brief, dirs);
    for (const row of routing.tools) {
      const trees = [row, ...Object.values(row.optionTrees ?? {})];
      for (const id of [row.tool, ...(row.options ?? []), ...trees.flatMap((x) => x.reaches ?? [])]) reached.add(id);
      const card = TABLE.some((r) => r.tool === row.tool) && row.card;
      if (card && !card.when.some((w) => signalHolds(w, routing.context))) disagree.add(row.tool);
    }
  }
  return { unreached: REGISTRY.map((t) => t.id).filter((id) => !reached.has(id)), disagree: [...disagree] };
}
