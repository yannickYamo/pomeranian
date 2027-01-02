// The layout-shift probe: a shift caused by input is excused, any other is counted.
import assert from "node:assert/strict";
import { test } from "node:test";
import { watchLayoutShift, takeShift } from "../measure/probes/speed.mjs";

// The probe runs in a page; here the page's input listener and shift observer are stand-ins.
function page() {
  const listeners = {};
  let deliver;
  globalThis.window = globalThis;
  globalThis.addEventListener = (type, fn) => (listeners[type] = fn);
  globalThis.PerformanceObserver = class {
    constructor(fn) {
      deliver = fn;
    }
    observe() {}
  };
  watchLayoutShift();
  return {
    input: (timeStamp) => listeners.input({ timeStamp }),
    shift: (startTime, value = 0.145, hadRecentInput = false) => deliver({ getEntries: () => [{ startTime, value, hadRecentInput }] }),
  };
}

test("a shift within 500 ms after a filled field is the customer's own", () => {
  const p = page();
  p.input(1000);
  p.shift(1100);
  p.shift(1500);
  assert.equal(takeShift(), 0);
});

test("a shift before the input is counted, even when it is delivered after", () => {
  const p = page();
  p.input(1000);
  p.shift(900);
  assert.equal(takeShift(), 0.145);
});

test("a shift more than 500 ms after the input is counted", () => {
  const p = page();
  p.input(1000);
  p.shift(1501);
  assert.equal(takeShift(), 0.145);
});

test("with no input, every shift is counted; one the browser marks as after input is not", () => {
  const p = page();
  p.shift(50);
  p.shift(60, 0.2, true);
  assert.equal(takeShift(), 0.145);
});
