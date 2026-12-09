// The command line: defaults, both ways of writing a value, and every refusal named.
import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMITS } from "../measure/limits.mjs";
import { parseArgs, readFlags } from "../measure/options.mjs";

test("an address alone takes every default", () => {
  const options = parseArgs(["http://localhost:3000/"]);
  assert.equal(options.url, "http://localhost:3000/");
  assert.deepEqual(options.widths, [1280, 390]);
  assert.equal(options.scale, null);
  assert.equal(options.maxShown, 6);
  assert.equal(options.settle, 800);
  assert.equal(options.timeoutMs, 30_000);
  assert.equal(options.limits, LIMITS);
  for (const off of ["decision", "dark", "page", "json", "axe", "help"]) assert.equal(options[off], false, off);
  for (const none of ["steps", "press", "ready", "shots", "inventory", "compare", "har", "sample", "summary", "config"])
    assert.equal(options[none], null, none);
});

test("a value is taken after the flag or after an equals sign", () => {
  assert.deepEqual(parseArgs(["u", "--widths", "390"]).widths, [390]);
  assert.deepEqual(parseArgs(["u", "--widths=1440,768"]).widths, [1440, 768]);
  const laptop = parseArgs(["u", "--widths", "1366x768,390"]);
  assert.deepEqual(laptop.widths, [1366, 390]);
  assert.deepEqual(laptop.heights, { 1366: 768 });
  assert.deepEqual(parseArgs(["u", "--film", "scroll"]).film, { what: "scroll", fps: 12, ms: 1200 });
  assert.equal(parseArgs(["u"]).film, null);
  assert.equal(parseArgs(["u", "--ready=[data-ready=true]"]).ready, "[data-ready=true]");
});

test("the address may come after the flags", () => {
  assert.equal(parseArgs(["--dark", "--steps", "walk.mjs", "http://x.test/"]).url, "http://x.test/");
});

test("switches and numbers are read as what they are", () => {
  const options = parseArgs(["u", "--dark", "--page", "--axe", "--max", "12", "--wait", "0", "--timeout", "120", "--scale", "13,16,20"]);
  assert.equal(options.dark && options.page && options.axe, true);
  assert.equal(options.maxShown, 12);
  assert.equal(options.settle, 0);
  assert.equal(options.timeoutMs, 120_000);
  assert.deepEqual(options.scale, [13, 16, 20]);
});

test("-h is help", () => {
  assert.equal(readFlags(["-h"]).flags.help, true);
});

test("sample hosts are trimmed and lowered", () => {
  assert.deepEqual(parseArgs(["u", "--sample", " Example.com, cdn.example.com ,"]).sample, ["example.com", "cdn.example.com"]);
  assert.deepEqual(parseArgs(["u", "--sample", "none"]).sample, ["none"]);
});

const refused = [
  [["u", "--nope"], /unknown flag --nope/],
  [["u", "--steps"], /--steps needs a value/],
  [["u", "second"], /unexpected argument second/],
  [["u", "-steps", "walk.mjs"], /unexpected argument -steps/],
  [["u", "--widths", "wide"], /--widths needs numbers/],
  [["u", "--widths", "1280,0"], /--widths needs numbers/],
  [["u", "--widths", "1366x"], /--widths needs numbers/],
  [["u", "--widths", "1366x768,1366x900"], /names a width twice/],
  [["u", "--scale", "13,x"], /--scale needs numbers/],
  [["u", "--timeout", "0"], /--timeout needs a number of seconds from 1 to 3600/],
  [["u", "--timeout", "4000"], /--timeout needs a number of seconds/],
  [["u", "--max", "1.5"], /--max takes a whole number, not "1.5"/],
  [["u", "--wait", "-1"], /--wait takes a whole number/],
];
for (const [argv, message] of refused) {
  test(`refused: ${argv.slice(1).join(" ")}`, () => assert.throws(() => parseArgs(argv), message));
}
