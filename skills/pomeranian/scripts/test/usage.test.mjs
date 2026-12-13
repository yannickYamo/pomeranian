// What a run cost, read from a transcript: turns, the context each replayed, and repeats.
import assert from "node:assert/strict";
import { test } from "node:test";
import { costOf, heldTo, kindOf, sessionCost } from "../measure/usage.mjs";

const turn = (id, read, calls = [], written = 0) =>
  JSON.stringify({
    type: "assistant",
    message: {
      id,
      usage: { input_tokens: 2, cache_read_input_tokens: read, cache_creation_input_tokens: written, output_tokens: 100 },
      content: calls.map(([name, input]) => ({ type: "tool_use", name, input })),
    },
  });
const measure = ["Bash", { command: "node scripts/measure.mjs http://x --steps w.mjs" }];

test("a call is named by what it was for", () => {
  assert.equal(kindOf(...measure), "measure");
  assert.equal(kindOf("Read", { file_path: "/p/.pomeranian/shots/a.png" }), "look at pictures");
  assert.equal(kindOf("Read", { file_path: "/x/skills/pomeranian/references/screens.md" }), "read the guide");
  assert.equal(kindOf("Bash", { command: "sed -n 1,9p src/app.css" }), "other shell");
});

test("cost is turns times the context each replayed; a streamed message counts once", () => {
  const lines = [turn("a", 1000, [measure]), turn("a", 1000, [measure]), turn("b", 3000, [], 500), "not json"];
  const cost = costOf(lines);
  assert.equal(cost.turns, 2);
  assert.equal(cost.replayed, 1002 + 3502);
  assert.equal(cost.measures, 2);
  assert.equal(cost.peakContext, 3502);
  assert.deepEqual(cost.spent.measure, { turns: 1, tokens: 1002 });
});

test("a session adds its agents up and keeps the context of the agent that replayed most", () => {
  const cost = sessionCost([costOf([turn("a", 1000)]), costOf([turn("b", 5000, [measure])])]);
  assert.deepEqual([cost.agents, cost.turns, cost.measures, cost.peakContext], [2, 2, 1, 5002]);
});

test("a budget names each line over it", () => {
  const held = heldTo({ turns: 80, measures: 2, out: 9 }, { turns: 70, measures: 5, replayed: 1 });
  assert.deepEqual(held, [
    { name: "turns", limit: 70, value: 80, over: true },
    { name: "measures", limit: 5, value: 2, over: false },
  ]);
});
