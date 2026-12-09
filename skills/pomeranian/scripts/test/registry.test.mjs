// The tool registry (assets/tools.json): every entry complete and shown, and the routing-accuracy eval.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { EFFECTS, FIELDS, REGISTRY, registryTool, ROLES, route, TABLE, toolCard } from "../measure/routing.mjs";
import { toolProblems } from "../measure/result-rules.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PROOFS = ["skill", "packages", "mcp", "command", "source", "files"];
const STAGES = ["direction", "system", "build", "picture", "motion", "film", "review"];
const SIGNALS = [
  "always",
  "public page",
  "app screen",
  "visited",
  "existing",
  "new public page",
  "picture",
  "motion",
  "gestures",
  "forms",
  "chart",
  "widget",
  "ai",
  "cinematic",
  "demo",
  "delight",
  "figures",
  "phone",
  "showcase",
  "reference",
  "first run",
];
// A name in the guide's table or the effects catalogue: the tool names in it, markdown and asides removed.
const toolNames = (cell) =>
  cell
    .replace(/\*\*\([^)]*\)\*\*/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[`*]/g, "")
    .split(/,| then | with |;/)
    .map((x) => x.trim())
    .filter(Boolean);

test("every registry entry has its fields, a known proof, and a card that shows every field", () => {
  const ids = new Set();
  for (const t of REGISTRY) {
    assert.ok(!ids.has(t.id), `${t.id} twice`);
    ids.add(t.id);
    for (const k of Object.keys(t)) assert.ok(FIELDS.includes(k), `${t.id}: unknown field ${k}`);
    for (const k of ["id", "label", "role", "part", "stage", "kind", "not", "practice", "install", "ux"])
      assert.ok(String(t[k] ?? "").trim(), `${t.id}: ${k}`);
    assert.ok(ROLES.includes(t.role), `${t.id}: role ${t.role}`);
    assert.ok(STAGES.includes(t.stage), `${t.id}: stage ${t.stage}`);
    assert.ok(existsSync(path.join(here, "../../references", t.ux)), `${t.id}: references/${t.ux} does not exist`);
    for (const w of [...t.when, ...(t.commands ?? []).flatMap((m) => m.when)])
      assert.ok(SIGNALS.includes(w), `${t.id}: unknown signal ${w}`);
    for (const m of t.commands ?? []) {
      assert.ok(ROLES.includes(m.role) && STAGES.includes(m.stage) && m.practice, `${t.id} ${m.name}: role, stage, practice`);
      assert.ok(toolCard(t).includes(`command ${m.name}`), `${t.id}: card lacks command ${m.name}`);
    }
    assert.ok(Array.isArray(t.when), `${t.id}: when`);
    assert.ok(Object.keys(t.proof).length && Object.keys(t.proof).every((k) => PROOFS.includes(k)), `${t.id}: proof`);
    const card = toolCard(t);
    for (const k of ["label", "part", "stage", "kind", "not", "practice", "install"])
      assert.ok(card.includes(t[k]), `${t.id}: card lacks ${k}`);
    for (const s of t.skills ?? []) assert.ok(card.includes(s), `${t.id}: card lacks skill ${s}`);
    assert.equal(registryTool(t.id), t);
    assert.equal(registryTool(t.label), t);
  }
});

test("routing accuracy: each labelled brief routes its parts and offers the right options", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "pomeranian-skills-"));
  for (const t of REGISTRY.filter((x) => x.kind === "skill")) {
    mkdirSync(path.join(dir, t.id), { recursive: true });
    writeFileSync(path.join(dir, t.id, "SKILL.md"), `---\nname: ${t.id}\n---\n`);
  }
  const { cases } = JSON.parse(readFileSync(path.join(here, "../fixtures/routing-eval.json"), "utf8"));
  let right = 0;
  const misses = [];
  for (const c of cases) {
    const all = route(c.brief, [dir]).tools;
    const rows = all.filter((t) => t.options);
    const byPart = Object.fromEntries(rows.map((r) => [r.part, r.options]));
    const named = new Set(all.map((t) => t.tool));
    const commandsOf = (tool) => all.find((t) => t.tool === tool)?.commands ?? [];
    const wrong = [
      ...c.parts.filter((p) => !byPart[p]).map((p) => `missing ${p}`),
      ...(c.absent ?? []).filter((p) => byPart[p]).map((p) => `unwanted ${p}`),
      ...Object.entries(c.includes ?? {}).flatMap(([p, ids]) =>
        ids.filter((id) => !byPart[p]?.includes(id)).map((id) => `${p} lacks ${id}`),
      ),
      ...Object.entries(c.excludes ?? {}).flatMap(([p, ids]) =>
        ids.filter((id) => byPart[p]?.includes(id)).map((id) => `${p} offers ${id}`),
      ),
      ...(c.rows ?? []).filter((t) => !named.has(t)).map((t) => `no row ${t}`),
      ...(c.absentRows ?? []).filter((t) => named.has(t)).map((t) => `unwanted row ${t}`),
      ...Object.entries(c.commands ?? {}).flatMap(([t, cs]) => cs.filter((m) => !commandsOf(t).includes(m)).map((m) => `${t} lacks ${m}`)),
      ...Object.entries(c.notCommands ?? {}).flatMap(([t, cs]) =>
        cs.filter((m) => commandsOf(t).includes(m)).map((m) => `${t} given ${m}`),
      ),
    ];
    if (wrong.length) misses.push(`${c.id}: ${wrong.join(", ")}`);
    else right++;
  }
  assert.deepEqual(misses, [], `${right}/${cases.length} cases right`);
});

test("coverage: every tool the guide's table, the effects catalogue and the router name is in the registry", () => {
  const table = readFileSync(path.join(here, "../../references/tools.md"), "utf8")
    .split("\n")
    .filter((l) => /^\| /.test(l) && !/^\| Tool|^\|---/.test(l))
    .map((l) => l.split("|")[1].trim())
    .filter((n) => !n.startsWith("**"));
  const missing = [];
  for (const cell of table) {
    const names = toolNames(cell);
    // One name in a row resolving is enough when the rest are its parts (Impeccable `layout`, `typeset`).
    if (!names.some((n) => registryTool(n))) missing.push(`tools.md: ${cell}`);
    else
      for (const n of names.filter((x) => /^[A-Z]|-/.test(x) && x.split(" ").length <= 3))
        if (!registryTool(n)) missing.push(`tools.md: ${n} (in ${cell})`);
  }
  for (const e of EFFECTS) {
    if (e.tool !== "floor" && !registryTool(e.tool)) missing.push(`effects.json ${e.name}: ${e.tool}`);
    if (e.skill && !registryTool(e.skill)) missing.push(`effects.json ${e.name}: skill ${e.skill}`);
  }
  for (const row of TABLE.filter((r) => !r.anyTool)) if (!registryTool(row.tool)) missing.push(`router: ${row.tool}`);
  assert.deepEqual(missing, []);
});

test("aliases name one tool each", () => {
  const seen = new Map();
  for (const t of REGISTRY)
    for (const a of [t.id, t.label, ...(t.aliases ?? [])]) {
      const k = a.toLowerCase();
      assert.ok(!seen.has(k) || seen.get(k) === t.id, `${a}: ${seen.get(k)} and ${t.id}`);
      seen.set(k, t.id);
    }
});

test("a skill's commands are routed by context and each must be run or skipped with a reason", () => {
  const app = route("- **Register:** worked in all day\n- **Job:** settle invoices\n- **Needs:** forms\n", []);
  const imp = app.tools.find((t) => t.tool === "impeccable");
  assert.ok(
    ["shape", "clarify", "harden", "layout", "typeset", "critique", "polish"].every((c) => imp.commands.includes(c)),
    imp.commands.join(),
  );
  assert.ok(!imp.commands.includes("overdrive"));
  const routing = { tools: [{ ...imp, installed: true }] };
  const ran = (extra) =>
    toolProblems({ tools: [{ tool: "impeccable", part: imp.part, why: "w", ran: true, receipt: "r", ...extra }] }, routing);
  assert.deepEqual(ran({ commands: imp.commands }), []);
  assert.match(ran({ commands: ["polish"] }).join(), /command shape not run/);
  assert.deepEqual(ran({ commands: imp.commands.filter((c) => c !== "harden"), skipped_commands: { harden: "brief: x" } }).length, 0);
});

test("closed loopholes: a floor picture on a public page, a short brief quote, a self-declared quick effort", () => {
  const brief = "- **Register:** public page\n- **Job:** book a table\n- **Needs:** picture\n";
  const routing = route(brief, []);
  const pic = routing.tools.find((t) => t.part === "picture");
  const run = (entry, effort) =>
    toolProblems({ effort, tools: [{ part: "picture", why: "w", ...entry }] }, { ...routing, tools: [pic] }, brief);
  assert.match(
    run({ tool: "picture", ran: false, skipped_why: "floor: a few SVG paths draw it" }).join(),
    /made by a picture tool on a public page/,
  );
  assert.match(run({ tool: "picture", ran: false, skipped_why: "brief: a" }).join(), /at least four/);
  assert.match(run({ tool: "picture", ran: false, skipped_why: "for time" }, "quick").join(), /not accepted at quick/);
});
