// What a product already ships, read from its files: the faces chosen, the colour tokens.
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { coloursIn, facesIn, houseOf } from "../house.mjs";

test("the first name of a stack is the face chosen; fallbacks and generic names are not", () => {
  assert.deepEqual(facesIn('body { font-family: "Inter", Arial, sans-serif; } code { font-family: monospace }'), ["Inter"]);
});

test("a face loaded by a package or a framework counts", () => {
  assert.deepEqual(facesIn('import "@fontsource-variable/instrument-sans";\nimport x from "@fontsource/gloock/400.css";'), [
    "instrument sans",
    "gloock",
  ]);
  assert.deepEqual(facesIn('import { Inter, Roboto_Mono } from "next/font/google";'), ["Inter", "Roboto Mono"]);
});

test("colour tokens are read with their values; a size token is not a colour", () => {
  assert.deepEqual(coloursIn(":root { --brand: #1d4ed8; --ink: oklch(0.2 0.02 250); --gap: 8px; }"), [
    "--brand #1d4ed8",
    "--ink oklch(0.2 0.02 250)",
  ]);
});

test("a project is read whole, and an empty one has no house", () => {
  const folder = mkdtempSync(path.join(tmpdir(), "pomeranian-house-"));
  assert.deepEqual(houseOf(folder), { faces: [], colours: [], kit: [], files: [] });
  writeFileSync(path.join(folder, "site.css"), "h1 { font-family: Inter; font-weight: 900 } :root { --brand: #ff4d1f }");
  writeFileSync(path.join(folder, "DESIGN.md"), "# Design");
  writeFileSync(path.join(folder, "package.json"), '{"dependencies":{"tailwindcss":"4"}}');
  assert.deepEqual(houseOf(folder), { faces: [["Inter", 1]], colours: ["--brand #ff4d1f"], kit: ["tailwindcss"], files: ["DESIGN.md"] });
});
