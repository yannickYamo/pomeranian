import assert from "node:assert/strict";
import test from "node:test";
import { combinations, parse } from "../tune.mjs";

test("every combination of the dials, in order", () => {
  assert.deepEqual(
    combinations([
      ["cell", ["2", "3"]],
      ["inks", ["2"]],
    ]),
    [
      { cell: "2", inks: "2" },
      { cell: "3", inks: "2" },
    ],
  );
});

test("a run names a page, a dial and a clip, and stays within 12 combinations", () => {
  assert.throws(() => parse(["http://x.test/", "--dial", "cell=2,3"]), /usage/);
  assert.throws(() => parse(["http://x.test/", "--dial", "cell", "--clip", "0,0,10,10"]), /name=v1,v2/);
  assert.throws(() => parse(["http://x.test/", "--dial", "a=1,2,3,4", "--dial", "b=1,2,3,4", "--clip", "0,0,9,9"]), /16 combinations/);
  assert.equal(parse(["http://x.test/", "--dial", "cell=2,3", "--clip", "0,0,10,10"]).width, 1280);
});
