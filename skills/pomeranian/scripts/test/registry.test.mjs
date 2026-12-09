// The tool registry (assets/tools.json): every entry complete and shown, and the routing-accuracy eval.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { FIELDS, REGISTRY, registryTool, route, toolCard } from "../measure/routing.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PROOFS = ["skill", "packages", "mcp", "command", "source", "files"];

test("every registry entry has its fields, a known proof, and a card that shows every field", () => {
  const ids = new Set();
  for (const t of REGISTRY) {
    assert.ok(!ids.has(t.id), `${t.id} twice`);
    ids.add(t.id);
    for (const k of Object.keys(t)) assert.ok(FIELDS.includes(k), `${t.id}: unknown field ${k}`);
    for (const k of ["id", "label", "part", "stage", "kind", "not", "practice", "install"])
      assert.ok(String(t[k] ?? "").trim(), `${t.id}: ${k}`);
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
    const rows = route(c.brief, [dir]).tools.filter((t) => t.options);
    const byPart = Object.fromEntries(rows.map((r) => [r.part, r.options]));
    const wrong = [
      ...c.parts.filter((p) => !byPart[p]).map((p) => `missing ${p}`),
      ...(c.absent ?? []).filter((p) => byPart[p]).map((p) => `unwanted ${p}`),
      ...Object.entries(c.includes ?? {}).flatMap(([p, ids]) =>
        ids.filter((id) => !byPart[p]?.includes(id)).map((id) => `${p} lacks ${id}`),
      ),
      ...Object.entries(c.excludes ?? {}).flatMap(([p, ids]) =>
        ids.filter((id) => byPart[p]?.includes(id)).map((id) => `${p} offers ${id}`),
      ),
    ];
    if (wrong.length) misses.push(`${c.id}: ${wrong.join(", ")}`);
    else right++;
  }
  assert.deepEqual(misses, [], `${right}/${cases.length} cases right`);
});
