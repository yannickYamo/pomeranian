// The tool registry (assets/tools.json): every entry complete and shown, and the routing-accuracy eval.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { EFFECTS, REGISTRY, REGISTRY_FILE, registryTool, route, TABLE, toolCard } from "../measure/routing.mjs";
import { allInstalled, registryProblems, routeSample } from "../measure/registry.mjs";
import { toolProblems } from "../measure/result-rules.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = allInstalled();

// A name in the guide's table or the effects catalogue: the tool names in it, markdown and asides removed.
const toolNames = (cell) =>
  cell
    .replace(/\*\*\([^)]*\)\*\*/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[`*]/g, "")
    .split(/,| then | with |;/)
    .map((x) => x.trim())
    .filter(Boolean);

test("the registry keeps its own rules: fields, vocabularies, a route to every tool, a maker for every artifact", () => {
  assert.deepEqual(registryProblems(REGISTRY_FILE), []);
});

test("every card shows each field, branch and companion, and each tool is found by its id and label", () => {
  for (const t of REGISTRY) {
    const card = toolCard(t);
    for (const k of ["label", "part", "stage", "kind", "not", "practice", "install"])
      assert.ok(card.includes(t[k]), `${t.id}: card lacks ${k}`);
    for (const x of [...(t.commands ?? []), ...(t.sections ?? [])]) assert.ok(card.includes(x.name), `${t.id}: card lacks ${x.name}`);
    for (const id of t.with ?? []) assert.ok(card.includes(id), `${t.id}: card lacks ${id}`);
    assert.equal(registryTool(t.id), t);
    assert.equal(registryTool(t.label), t);
  }
});

test("the validator catches a tool with no route, an unknown principle and an artifact nobody makes", () => {
  const orphan = {
    ...REGISTRY.find((t) => t.id === "zdog"),
    id: "orphan",
    label: "Orphan",
    aliases: [],
    when: [],
    serves: ["nope"],
    takes: ["film"],
  };
  const file = { ...REGISTRY_FILE, tools: [...REGISTRY.filter((t) => !t.gives.includes("film")), orphan] };
  const found = registryProblems(file).join("\n");
  assert.match(found, /orphan: no route to it/);
  assert.match(found, /orphan: unknown principle nope/);
  assert.match(found, /orphan: takes film, which nothing makes/);
});

test("routing accuracy: each labelled brief routes its parts and offers the right options", () => {
  const { cases } = JSON.parse(readFileSync(path.join(here, "../fixtures/routing-eval.json"), "utf8"));
  let right = 0;
  const misses = [];
  for (const c of cases) {
    const routing = route(c.brief, [dir]);
    const all = routing.tools;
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
      ...routing.principles.filter((p) => !p.servedBy.length).map((p) => `no tool serves ${p.id}`),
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

test("a skill's commands are routed by context, for the tool's own use; none is required one by one", () => {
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
  assert.deepEqual(ran({ commands: ["shape"] }), []);
  assert.deepEqual(ran({ commands: ["layout", "typeset", "critique", "polish"] }), []);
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

test("every tool is reached by some brief, as route() shows it, and the routing table keeps within each card's signals", () => {
  assert.deepEqual(routeSample([dir]), { unreached: [], disagree: [] });
});

test("a tool always used with another is claimed with it, whether the first is a skill or a library", async () => {
  const { claimed } = await import("../measure/tool-use.mjs");
  const needs = (tool, installed) => claimed({ tools: [{ tool, ran: true }] }, "/p/.pomeranian/result.json", installed).map((n) => n.skill);
  assert.ok(needs("blender-web-3d", (n) => n === "blender-web-3d").includes("gltf-transform"));
  assert.ok(needs("gsap", () => true).includes("gsap-core"));
  assert.ok(!needs("gsap", () => true).includes("gsap-react"));
});

test("a section file read is recorded as that part of its skill, at the skill's root or in its references", async () => {
  const { skillsUsed } = await import("../run-gate.mjs");
  const read = (file_path) => JSON.stringify({ message: { content: [{ type: "tool_use", id: "r", name: "Read", input: { file_path } }] } });
  const used = skillsUsed([
    read("/h/.claude/skills/transitions-dev/10-success-check.md"),
    read("/h/.claude/skills/impeccable/reference/polish.md"),
  ]);
  assert.ok(used.has("transitions-dev 10-success-check") && used.has("impeccable polish"));
  assert.ok(!skillsUsed([read("/h/.claude/skills/animate/SKILL.md")]).has("animate SKILL"));
});

test("what does not work together is a link in the registry, checked and shown on both cards' side", () => {
  const withClash = REGISTRY.filter((t) => t.clashes?.length);
  assert.ok(withClash.length >= 5);
  for (const t of withClash)
    for (const c of t.clashes) assert.ok(toolCard(t).includes(`does not work with ${c.tool}`), `${t.id}: card lacks ${c.tool}`);
  const broken = structuredClone(REGISTRY_FILE);
  broken.tools.find((t) => t.id === "lenis").clashes = [{ tool: "no-such-tool", why: "x" }];
  assert.ok(registryProblems(broken).some((line) => /lenis: clashes with unknown tool no-such-tool/.test(line)));
});

test("a card too thin to act on is a registry problem", () => {
  const thin = structuredClone(REGISTRY_FILE);
  thin.tools[0].practice = "Does things.";
  assert.ok(registryProblems(thin).some((line) => /too thin to act on/.test(line)));
});

test("a step named twice on a card says, each time, the file its layout has", async () => {
  const { registryProblems } = await import("../measure/registry.mjs");
  const { REGISTRY_FILE } = await import("../measure/routing.mjs");
  const file = structuredClone(REGISTRY_FILE);
  const card = file.tools.find((t) => t.id === "design-taste-frontend");
  delete card.commands.find((c) => c.name === "draw").file;
  assert.ok(registryProblems(file).some((problem) => /draw: named twice/.test(problem)));
});
