// The physics shapes' pure logic: how many a window shows, where they start and where the
// still puts them, the pull to the centre, the palette from the tokens, and the still's marks.
import assert from "node:assert/strict";
import { test } from "node:test";

import { DEFAULT_SHAPES, type ShapeKind, type ShapeSpec } from "../src/components/scenes/shapes/data.ts";
import { COUNT, HOLD, NARROW, PULL, VIEW_HEIGHT, clusterRadius, compose, countFor, holdOf, pick, pullOn, reach, scatter, spanOf, zoomFor } from "../src/components/scenes/shapes/layout.ts";
import { conePath, marksOf } from "../src/components/scenes/shapes/marks.ts";
import { hex, paletteFrom, toLch, toneOf } from "../src/components/scenes/shapes/palette.ts";

const KINDS: ShapeKind[] = ["ball", "capsule", "ring", "block", "cone"];
const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const light = paletteFrom(0.15, 255, 0.99);

test("a phone-wide window shows half the shapes; an unknown width counts as wide", () => {
  assert.equal(countFor(390), COUNT.narrow);
  assert.equal(countFor(NARROW - 1), COUNT.narrow);
  assert.equal(countFor(NARROW), COUNT.wide);
  assert.equal(countFor(1280), COUNT.wide);
  assert.equal(countFor(0), COUNT.wide);
  assert.deepEqual([COUNT.wide, COUNT.narrow], [24, 12]);
});

test("the default list has a shape for every body, and its first twelve hold every kind", () => {
  assert.equal(DEFAULT_SHAPES.length, COUNT.wide);
  const narrow = pick(DEFAULT_SHAPES, COUNT.narrow);
  for (const kind of KINDS) assert.ok(narrow.some((spec) => spec.kind === kind), `no ${kind} on a phone`);
  assert.ok(new Set(narrow.map((spec) => spec.tone)).size >= 5);
});

test("pick takes the first shapes in order, repeats a short list, and gives none for none", () => {
  const two: ShapeSpec[] = [
    { kind: "ball", size: 1, tone: 0 },
    { kind: "cone", size: 1, tone: 1 },
  ];
  assert.deepEqual(pick(DEFAULT_SHAPES, 3), DEFAULT_SHAPES.slice(0, 3));
  assert.deepEqual(
    pick(two, 5).map((spec) => spec.kind),
    ["ball", "cone", "ball", "cone", "ball"],
  );
  assert.deepEqual(pick(two, 0), []);
  assert.deepEqual(pick([], 4), []);
});

test("the composed arrangement overlaps nowhere, is centred, and is the same every time", () => {
  for (const count of [1, 6, 12, 24]) {
    const shapes = pick(DEFAULT_SHAPES, count);
    const placed = compose(shapes);
    assert.equal(placed.length, count);
    for (let a = 0; a < count; a++)
      for (let b = a + 1; b < count; b++) {
        const apart = Math.hypot(placed[a].at[0] - placed[b].at[0], placed[a].at[1] - placed[b].at[1]);
        assert.ok(apart >= reach(shapes[a]) + reach(shapes[b]), `${count}: shapes ${a} and ${b} overlap`);
      }
    const xs = placed.flatMap((place, i) => [place.at[0] - reach(shapes[i]), place.at[0] + reach(shapes[i])]);
    assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs)) < 1e-9, `${count}: not centred`);
    assert.deepEqual(compose(shapes), placed);
  }
});

test("the largest shape sits nearest the middle and the cluster's radius holds every shape", () => {
  const placed = compose(DEFAULT_SHAPES);
  const radius = clusterRadius(DEFAULT_SHAPES, placed);
  const fromCentre = placed.map((place) => Math.hypot(place.at[0], place.at[1]));
  const largest = DEFAULT_SHAPES.reduce((best, spec, i) => (reach(spec) > reach(DEFAULT_SHAPES[best]) ? i : best), 0);
  // Centring on the bounding box can move the first-placed shape off the exact origin, never far.
  assert.ok(fromCentre[largest] < reach(DEFAULT_SHAPES[largest]));
  placed.forEach((_, i) => assert.ok(fromCentre[i] + reach(DEFAULT_SHAPES[i]) <= radius + 1e-9));
  assert.equal(clusterRadius([], []), 0);
});

test("the live scene starts in a ring outside the cluster with no two bodies inside each other", () => {
  for (const count of [COUNT.narrow, COUNT.wide]) {
    const shapes = pick(DEFAULT_SHAPES, count);
    const radius = clusterRadius(shapes, compose(shapes));
    const starts = scatter(shapes, radius);
    assert.deepEqual(scatter(shapes, radius), starts);
    for (let a = 0; a < count; a++) {
      assert.ok(Math.hypot(starts[a].at[0], starts[a].at[1]) >= radius, `${count}: body ${a} starts inside the cluster`);
      for (let b = a + 1; b < count; b++)
        assert.ok(distance(starts[a].at, starts[b].at) >= reach(shapes[a]) + reach(shapes[b]) - 1e-9, `${count}: bodies ${a} and ${b} start overlapping`);
    }
  }
});

test("the pull is a spring to the centre, stiffer in depth, and capped far out", () => {
  assert.deepEqual(pullOn([0, 0, 0]).map(Math.abs), [0, 0, 0]);
  assert.deepEqual(pullOn([1, -1, 0]), [-PULL.strength, PULL.strength, -0]);
  assert.equal(pullOn([0, 0, 0.1])[2], -0.1 * PULL.strength * PULL.flatten);
  const far = pullOn([30, 40, 0]);
  assert.ok(Math.abs(Math.hypot(...far) - PULL.most) < 1e-9);
  assert.ok(Math.abs(far[0] / far[1] - 0.75) < 1e-9, "the cap keeps the direction");
});

test("a body at rest is only held: it feels a share of the pull, and all of it once it moves", () => {
  assert.equal(holdOf(0), HOLD.atRest);
  assert.equal(holdOf(HOLD.fullAt), 1);
  assert.equal(holdOf(HOLD.fullAt * 10), 1);
  assert.equal(holdOf(-1), HOLD.atRest);
  assert.ok(holdOf(HOLD.fullAt / 2) > HOLD.atRest && holdOf(HOLD.fullAt / 2) < 1);
  assert.ok(HOLD.atRest > 0 && HOLD.atRest < 0.5, "held, but never let go");
});

test("the zoom fits the span to the stage's shorter side", () => {
  assert.equal(zoomFor(800, 600, VIEW_HEIGHT), 1);
  assert.equal(zoomFor(300, 600, VIEW_HEIGHT), 0.5);
  assert.equal(zoomFor(800, 600, VIEW_HEIGHT / 2), 2);
  assert.equal(zoomFor(0, 600, 10), 1);
  assert.ok(spanOf(4) > 8, "the span leaves room round the cluster");
});

test("the palette is six distinct pastels in the accent's family, light or dark by the ground", () => {
  const dark = paletteFrom(0.13, 255, 0.17);
  assert.equal(light.dark, false);
  assert.equal(dark.dark, true);
  for (const palette of [light, dark]) {
    assert.equal(new Set(palette.tones).size, 6);
    for (const tone of [...palette.tones, palette.shadow, palette.bounce, palette.key]) assert.match(tone, /^#[0-9a-f]{6}$/);
    for (const tone of palette.tones) {
      const [l, c] = toLch([1, 3, 5].map((at) => parseInt(tone.slice(at, at + 2), 16)) as [number, number, number]);
      assert.ok(l > 0.76 && l < 0.88, `${tone} is not light enough to be a pastel (${l})`);
      assert.ok(c > 0.04 && c < 0.13, `${tone} is grey or candy (${c})`);
    }
  }
  const [, , hue] = toLch([1, 3, 5].map((at) => parseInt(light.tones[0].slice(at, at + 2), 16)) as [number, number, number]);
  assert.ok(Math.abs(hue - 255) < 6, `the first tone keeps the accent's hue (${hue})`);
});

test("a grey or a loud accent still gives pastels: the chroma is held between its limits", () => {
  assert.deepEqual(paletteFrom(0, 255, 0.99).tones, paletteFrom(0.05, 255, 0.99).tones);
  assert.deepEqual(paletteFrom(0.4, 30, 0.99).tones, paletteFrom(0.2, 30, 0.99).tones);
  assert.equal(hex(1, 0, 0), "#ffffff");
  assert.equal(hex(0, 0, 0), "#000000");
});

test("a tone is an index that wraps or a colour passed through", () => {
  assert.equal(toneOf(0, light), light.tones[0]);
  assert.equal(toneOf(6, light), light.tones[0]);
  assert.equal(toneOf(-1, light), light.tones[5]);
  assert.equal(toneOf("#f2c9a0", light), "#f2c9a0");
});

test("the still draws one mark per shape, back to front, in the shape's own tone", () => {
  const shapes = pick(DEFAULT_SHAPES, COUNT.narrow);
  const placed = compose(shapes);
  const marks = marksOf(shapes, placed, light);
  assert.equal(marks.length, shapes.length);
  const depths = [...placed].map((place) => place.at[2]).sort((a, b) => a - b);
  const byDepth = [...shapes.keys()].sort((a, b) => placed[a].at[2] - placed[b].at[2]);
  assert.deepEqual(depths, byDepth.map((i) => placed[i].at[2]));
  marks.forEach((mark, n) => {
    const spec = shapes[byDepth[n]];
    assert.equal(mark.kind, spec.kind);
    assert.equal(mark.color, toneOf(spec.tone, light));
    assert.equal(mark.gloss, spec.finish === "gloss");
    // SVG's y runs down.
    assert.ok(Math.abs(mark.y + placed[byDepth[n]].at[1]) < 1e-3);
    if (spec.kind === "ball" || spec.kind === "ring") assert.equal(mark.turn, 0);
  });
});

test("the still's cone is one closed outline inside the cone's own width and height", () => {
  const path = conePath(0.8, 0.82, 0.2);
  assert.match(path, /^M .* Z$/);
  assert.equal(path.split(" A ").length, 4, "three rounded corners");
  // Each arc ends on the next straight side: the end points sit within the cone's box.
  const points = [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)(?= [ALZ]|$)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.equal(points.length, 6);
  for (const [x, y] of points) assert.ok(Math.abs(x) <= 0.8 && Math.abs(y) <= 0.82, `${x},${y} is outside the cone`);
  assert.ok(points.some(([, y]) => y === 0.82), "the base is flat at the bottom");
  assert.deepEqual(points[0], [-points[1][0], points[1][1]], "the tip is symmetric");
});
