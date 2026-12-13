// What the page behind a picture is told about its edge.
import assert from "node:assert/strict";
import { test } from "node:test";
import { seamAdvice } from "../pictures.mjs";

test("a flat edge gives its colour for the page behind it", () => {
  assert.match(seamAdvice({ hex: "#121f38", stray: 2 }, "left"), /^#121f38 flat: set the page behind the picture to #121f38/);
});

test("an edge that is not flat fades toward the picture, from the side read", () => {
  assert.match(seamAdvice({ hex: "#7f7f7f", stray: 40 }, "left"), /not flat.*linear-gradient\(to right, transparent, #000 18%\)/);
  assert.match(seamAdvice({ hex: "#7f7f7f", stray: 40 }, "bottom"), /to top/);
});
