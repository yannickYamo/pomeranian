// The scroll check's reach: a page longer than its stops says how much was left unread.
import assert from "node:assert/strict";
import { test } from "node:test";
import { sweepStops } from "../measure/sweep.mjs";

test("a page within reach is read to its end; a longer one names the px left unread", () => {
  assert.deepEqual(sweepStops(2400, 800), { stops: 6, unread: 0 });
  assert.deepEqual(sweepStops(24800, 800), { stops: 60, unread: 0 });
  // 60 stops of 400 px, plus the last viewport, reach 24,800 px of 30,000.
  assert.deepEqual(sweepStops(30000, 800), { stops: 60, unread: 5200 });
});
