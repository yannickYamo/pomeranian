// The report: the count, and the Markdown summary a build shows.
import assert from "node:assert/strict";
import { test } from "node:test";
import { firstLine, push, summary, tally } from "../measure/report.mjs";

const run = (states) => ({
  url: "http://x.test/",
  fail: 0,
  warn: 0,
  widths: [
    { width: 1280, states },
    { width: 390, states: { "as loaded": { fail: {}, warn: {}, info: {} } } },
  ],
});

test("push starts a list and adds to it", () => {
  const bucket = {};
  push(bucket, "a", 1);
  push(bucket, "a", 2);
  assert.deepEqual(bucket, { a: [1, 2] });
});

test("an error is read by its first line", () => {
  assert.equal(firstLine(new Error("timed out\n  at walk.mjs:3")), "timed out");
  assert.equal(firstLine("plain"), "plain");
});

test("the tally counts checks, not items", () => {
  const report = run({
    "as loaded": { fail: { contrast: ["a", "b", "c"] }, warn: { loud: ["x"], cut: ["y"] }, info: {} },
    open: { fail: { focus: ["d"] }, warn: {}, info: {} },
  });
  tally(report);
  assert.equal(report.fail, 2);
  assert.equal(report.warn, 2);
});

test("a clean run says so, with the widths", () => {
  const report = run({ "as loaded": { fail: {}, warn: {}, info: {} } });
  tally(report);
  const text = summary(report);
  assert.match(text, /^### Pomeranian measure/m);
  assert.match(text, /No measurable law is broken at 1280 and 390 px\./);
  assert.doesNotMatch(text, /\| Width \|/);
});

test("each failing check is a row: width, state, check, count, the first item", () => {
  const report = run({
    "as loaded": { fail: { "text contrast under WCAG AA": ["p.note is 2.1:1", "a.more is 3:1"] }, warn: {}, info: {} },
  });
  tally(report);
  const text = summary(report);
  assert.match(text, /\*\*1 failing check\(s\)/);
  assert.match(text, /\| 1280 \| as loaded \| text contrast under WCAG AA \| 2 \| p\.note is 2\.1:1 \|/);
});

test("what a page wrote cannot break the table or run as markup", () => {
  const long = "x".repeat(400);
  const report = run({
    "as loaded": { fail: { "console error": [`<img src=x onerror=alert(1)> a | b \`c\`\nnext ${long}`] }, warn: {}, info: {} },
  });
  tally(report);
  const row = summary(report)
    .split("\n")
    .find((line) => line.includes("console error"));
  assert.doesNotMatch(row, /<img/);
  assert.doesNotMatch(row, /`/);
  assert.match(row, /a \\\| b/);
  assert.ok(row.length < 320, `the row is ${row.length} characters`);
});
