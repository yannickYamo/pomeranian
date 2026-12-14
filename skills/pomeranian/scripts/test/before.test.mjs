// The before sheet: findings gathered once across states, the counts the proof compares,
// and a sheet that names each part.
import assert from "node:assert/strict";
import { test } from "node:test";
import { beforeSheet, counts, gathered } from "../measure/before.mjs";

const state = (fail, warn, info) => ({ fail, warn, info });
const report = {
  url: "http://x/",
  stepped: false,
  widths: [
    {
      width: 1280,
      states: {
        "as loaded": state(
          { "text cut": ["a", "b"] },
          { "two loud buttons": ["x"] },
          {
            "borrowed: emoji standing in for icons": ["🏠 Home"],
            "picture slot": ["1 icon(s)"],
            "choices on the first screen (Hick)": ["9"],
          },
        ),
      },
    },
    { width: 390, states: { "as loaded": state({ "text cut": ["a"] }, {}, { "borrowed: emoji standing in for icons": ["🏠 Home"] }) } },
  ],
};
const house = { faces: [["Inter", 3]], colours: [], kit: ["tailwindcss"], files: [], references: [] };

test("a finding is gathered once, with each example once", () => {
  assert.deepEqual(gathered(report, "fail"), [{ key: "text cut", states: 2, items: ["a", "b"] }]);
});

test("the counts are what the proof compares", () => {
  assert.deepEqual(counts(report), { fail: 1, warn: 1, borrowed: 1, slots: 1 });
});

test("the sheet names the journey, the borrowed parts, the slots, the house and what was not read", () => {
  const sheet = beforeSheet(report, house, ["lucide-react", "react"]);
  assert.match(sheet, /^Before: http:\/\/x\/ \(2 state\(s\) at 1280, 390 px\)/);
  assert.match(sheet, /- FAIL text cut \(2\): a \| b/);
  assert.match(sheet, /- emoji standing in for icons \(1\)/);
  assert.match(sheet, /Picture slots \(for a public page[^\n]*\):\n- 1 icon\(s\)/);
  assert.match(sheet, /choices on the first screen \(Hick\): 9/);
  assert.match(sheet, /faces Inter; built with tailwindcss; icons from lucide-react/);
  assert.match(sheet, /Not read: any state behind a press/);
});

test("a walked baseline does not say states were left unread", () => {
  assert.doesNotMatch(beforeSheet({ ...report, stepped: true }, house), /Not read/);
});
