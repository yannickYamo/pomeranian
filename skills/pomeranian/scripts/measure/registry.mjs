// The registry's own rules (assets/tools.json), one list for the tests and for a tool being
// plugged in (scripts/tool-intake.mjs): every field known, every signal, principle and artifact
// defined, every tool reachable, every artifact a tool takes made by some other.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIELDS, ROLES, STAGES } from "./routing.mjs";

const REFS = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../references");
export const PROOFS = ["skill", "packages", "mcp", "command", "source", "files"];
const REQUIRED = ["id", "label", "role", "stage", "part", "kind", "practice", "not", "install", "ux", "proof"];
const KINDS = ["command", "skill", "reference", "component", "script", "asset"];

/** Problems with one entry against the registry's vocabularies (`file` is the whole registry). */
function entryProblems(t, file, ids) {
  const signals = new Set(file.signals.map((s) => s.id));
  const principles = new Set(file.principles.map((p) => p.id));
  const artifacts = new Set(file.artifacts.map((a) => a.id));
  const at = (what) => `${t.id}: ${what}`;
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
  ];
  // Each branch of the tree is called by signals or by a condition the agent judges.
  for (const x of [...(t.commands ?? []), ...(t.sections ?? [])]) {
    const name = at(x.name);
    if (!x.when?.length && !x.if) found.push(`${name}: neither when nor if`);
    for (const w of [...(x.when ?? []), ...(x.unless ?? [])]) if (!signals.has(w)) found.push(`${name}: unknown signal ${w}`);
    if (x.tool && !ids.has(x.tool)) found.push(`${name}: unknown tool ${x.tool}`);
    if (x.kind && !KINDS.includes(x.kind)) found.push(`${name}: kind ${x.kind}`);
    if (!(x.practice ?? x.action)) found.push(`${name}: no practice or action`);
  }
  for (const w of t.when ?? []) if (!signals.has(w)) found.push(at(`unknown signal ${w}`));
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
