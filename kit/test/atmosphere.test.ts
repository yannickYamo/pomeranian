// The atmospheres' data: every kind has a shader and a palette, and a colour is read as the shader mixes it.
import assert from "node:assert/strict";
import { test } from "node:test";

import { type AtmosphereKind, fragmentOf, PALETTES, rgbOf } from "../src/components/scenes/atmosphere/shaders.ts";

const KINDS = Object.keys(PALETTES) as AtmosphereKind[];

test("every atmosphere has a whole shader: one scene, one main, the four colours", () => {
  assert.equal(KINDS.length, 6);
  for (const kind of KINDS) {
    const source = fragmentOf(kind);
    assert.ok(source.startsWith("#version 300 es"), kind);
    assert.equal(source.split("vec3 scene(vec2 uv)").length, 2, kind);
    assert.equal(source.split("void main()").length, 2, kind);
    for (const name of ["u_ground", "u_a", "u_b", "u_c", "u_time"]) assert.ok(source.lastIndexOf(name) > source.indexOf("vec3 scene"), `${kind} never uses ${name}`);
  }
});

test("every palette is four six-digit colours on a dark ground", () => {
  for (const kind of KINDS) {
    for (const hex of Object.values(PALETTES[kind])) assert.match(hex, /^#[0-9a-f]{6}$/, `${kind} ${hex}`);
    assert.ok(Math.max(...rgbOf(PALETTES[kind].ground)) < 0.02, `${kind} ground is not dark`);
  }
});

test("a colour is read in linear light, with or without its hash, and a bad one is black", () => {
  assert.deepEqual(rgbOf("#ffffff"), [1, 1, 1]);
  assert.deepEqual(rgbOf("000000"), [0, 0, 0]);
  const [r, g, b] = rgbOf(" #FF8000 ");
  assert.equal(r, 1);
  assert.ok(Math.abs(g - (128 / 255) ** 2.2) < 1e-9 && b === 0);
  assert.deepEqual(rgbOf("#fff"), [0, 0, 0]);
  assert.deepEqual(rgbOf("red"), [0, 0, 0]);
});
