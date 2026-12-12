// What a product already ships, read from its files: the faces chosen, the colour tokens.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { coloursIn, facesIn, hasHouse, houseOf } from "../house.mjs";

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
  assert.deepEqual(houseOf(folder), { faces: [], colours: [], kit: [], files: [], references: [] });
  writeFileSync(path.join(folder, "site.css"), "h1 { font-family: Inter; font-weight: 900 } :root { --brand: #ff4d1f }");
  writeFileSync(path.join(folder, "DESIGN.md"), "# Design");
  writeFileSync(path.join(folder, "package.json"), '{"dependencies":{"tailwindcss":"4"}}');
  assert.deepEqual(houseOf(folder), {
    faces: [["Inter", 1]],
    colours: ["--brand #ff4d1f"],
    kit: ["tailwindcss"],
    files: ["DESIGN.md"],
    references: [],
  });
});

test("a template, a brand folder or reference decks are a house before any code exists", () => {
  const folder = mkdtempSync(path.join(tmpdir(), "pomeranian-house-"));
  mkdirSync(path.join(folder, "design_refs"));
  mkdirSync(path.join(folder, "docs"));
  writeFileSync(path.join(folder, "docs", "Company template.pptx"), "");
  writeFileSync(path.join(folder, "notes.txt"), "");
  const house = houseOf(folder);
  assert.deepEqual(house.references.sort(), ["design_refs/", "docs/Company template.pptx"]);
  assert.equal(hasHouse(house), true);
  assert.equal(hasHouse(houseOf(mkdtempSync(path.join(tmpdir(), "pomeranian-house-")))), false);
});
