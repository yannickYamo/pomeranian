// The proof of an improvement: what was fixed, what is open, what is new, and a page that shows it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { compared, comparedText, proofPage } from "../measure/proof.mjs";

const report = (fail, warn, info = {}) => ({ url: "http://x/", widths: [{ width: 1280, states: { "as loaded": { fail, warn, info } } }] });
const before = report(
  { "text cut": ["a"] },
  { "two loud buttons": ["x"] },
  { "borrowed: gradient text": ["t", "u"], "picture slot": ["hero"] },
);
const after = report({}, { "two loud buttons": ["x"], "a slow press": ["y"] }, {});

test("a check gone is fixed, one in both is open, one only after is new", () => {
  const change = compared(before, after);
  assert.deepEqual(change.fixed, ["text cut"]);
  assert.deepEqual(change.open, ["two loud buttons"]);
  assert.deepEqual(change.added, ["a slow press"]);
  assert.deepEqual(
    change.counts.map((r) => [r.before, r.after]),
    [
      [1, 0],
      [1, 2],
      [2, 0],
      [1, 0],
    ],
  );
});

test("the text names each count before and after, and what is new", () => {
  const text = comparedText(compared(before, after));
  assert.match(text, /^After: failing checks 1 → 0; warnings 1 → 2; borrowed parts 2 → 0/);
  assert.match(text, /New since the baseline \(1\).*a slow press/);
});

test("the page escapes what it is given and holds a slider only with both pictures", () => {
  const change = { ...compared(before, after), fixed: ["<b>x</b>"] };
  const page = proofPage("shop", change, { before: null, after: null });
  assert.match(page, /&lt;b&gt;x&lt;\/b&gt;/);
  assert.doesNotMatch(page, /type="range"/);
  assert.match(proofPage("shop", change, { before: "data:a", after: "data:b" }), /type="range"/);
});

test("a check found only in states the baseline never read is not charged to the work", () => {
  const was = report({}, {});
  const now = {
    url: "http://x/",
    widths: [
      {
        width: 1280,
        states: {
          "as loaded": { fail: { "a new fault": ["a"] }, warn: {}, info: {} },
          "after save": { fail: { "text contrast": ["b"], "a new fault": ["c"] }, warn: {}, info: {} },
        },
      },
    ],
  };
  const change = compared(was, now);
  assert.deepEqual(change.added, ["a new fault"]);
  assert.deepEqual(change.unread, ["text contrast"]);
  assert.match(comparedText(change), /In states the baseline did not read \(1\), there before or not is unknown.*: text contrast/);
  // The count says how much of it is in the states both read: like is compared with like.
  const failing = change.counts.find((row) => row.label === "Failing checks");
  assert.deepEqual([failing.before, failing.after, failing.alike], [0, 2, 1]);
  assert.match(comparedText(change), /failing checks 0 → 2 \(1 in the states the baseline read\)/);
  assert.doesNotMatch(comparedText(compared(was, was)), /in the states the baseline read/);
});
