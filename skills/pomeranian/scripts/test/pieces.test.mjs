// The pieces inside the tools, and finding the one someone asked for.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fontshare, frontMatter, mengto, reactBits } from "../index-remote.mjs";
import { CASES, evaluate } from "../find-eval.mjs";
import { asked, find, fits, guidePieces, libraryPieces, markdownPieces, OWN, pieces, REMOTE, words } from "../measure/pieces.mjs";
import { contextOf } from "../measure/routing.mjs";

const bare = () => pieces([]);

test("words meet across endings and joined names", () => {
  assert.deepEqual(words("DitherVeil dithering"), ["dither", "veil", "dither"]);
  assert.deepEqual(words("pinning pin scrolls scroll"), ["pin", "pin", "scrol", "scrol"]);
  assert.deepEqual(words("ASCIIText"), ["ascii", "text"]);
});

test("a recipe file is one piece per section, the contents and setup left out", () => {
  const found = markdownPieces(
    "# Modal\n\n## Table of contents\n- a\n\n## When to use\n\nOpening a dialog over the page.\n\n## Setup\nnpm i\n",
    "/t/06-modal.md",
  );
  assert.deepEqual(
    found.map((p) => p.title),
    ["Modal: When to use"],
  );
  assert.equal(found[0].summary, "Opening a dialog over the page.");
  assert.equal(markdownPieces("# One idea\n\nThe whole file.", "/t/a.md")[0].title, "One idea");
});

test("a library is one piece per named entry", () => {
  const found = libraryPieces(
    JSON.stringify([{ id: "fan", name: "Four cards dealt into a fan", tones: ["bold"] }, { x: 1 }]),
    "/t/library/sections.json",
  );
  assert.deepEqual(
    found.map((p) => p.title),
    ["sections: Four cards dealt into a fan"],
  );
});

test("an installed skill's own files become pieces, found by what they do", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "tools-"));
  mkdirSync(path.join(dir, "transitions-dev"));
  writeFileSync(path.join(dir, "transitions-dev", "SKILL.md"), "---\nname: transitions-dev\n---\n# Transitions\n");
  writeFileSync(path.join(dir, "transitions-dev", "22-toast.md"), "# Toast\n\n## When to use\n\nA toast that slides in with an undo.\n");
  const [top] = find("toast with undo", pieces([dir]), 1);
  assert.equal(top.tool, "transitions-dev");
  assert.match(top.use, /load the transitions-dev skill and read .*22-toast\.md/);
});

test("React Bits' variants are one piece, its TypeScript and Tailwind form first", () => {
  const rows = reactBits({
    items: [
      { name: "Dither-JS-CSS", title: "Dither", description: "Retro dithered waves." },
      { name: "Dither-TS-TW", title: "Dither" },
      { name: "SoundCounter-JS" },
      { name: "SoundCounter-TS" },
    ],
  });
  assert.equal(rows.length, 2);
  assert.match(rows[0].use, /reactbits\.dev\/r\/Dither-TS-TW \(also JS-CSS\)/);
  assert.match(rows[1].use, /SoundCounter-TS \(also JS\)/);
});

test("dithered text points at the pieces that make it, the tool's own warning beside each", () => {
  const top = find("dithering animation on text", bare(), 3);
  assert.ok(top.some((h) => h.tool === "react-bits" && /Dither/.test(h.title)));
  const shader = top.find((h) => h.title === "effect: dithering");
  assert.ok(shader);
  assert.match(shader.not, /small text/);
});

test("a tool with no files to read is still found by what it is for", () => {
  assert.ok(find("bar chart for a dashboard", bare(), 5).some((h) => h.tool === "recharts" || h.tool === "dataviz" || h.tool === "shadcn"));
});

test("with no tools installed, the online requests still find an accepted piece", () => {
  const { rate, rows } = evaluate(
    CASES.filter((c) => c.online),
    bare(),
  );
  assert.ok(rows.length >= 10);
  assert.ok(rate >= 0.7, `only ${Math.round(rate * 100)}% of the online requests found an accepted piece`);
});

test("a Fontshare face is one piece: what it is for, its stylesheet line and its licence", () => {
  const [face] = fontshare({
    fonts: [
      {
        name: "Satoshi",
        slug: "satoshi",
        category: "Sans",
        license_type: "itf_ffl",
        story: "<div>Satoshi is a modernist sans serif.&nbsp;It suits branding. More.</div>",
        font_tags: [{ name: "Branding" }],
        styles: [{ weight: { number: 700 } }, { weight: { number: 400 } }, { weight: { number: 400 } }],
      },
    ],
  });
  assert.equal(face.title, "Fontshare Satoshi (sans typeface)");
  assert.match(face.use, /api\.fontshare\.com\/v2\/css\?f\[\]=satoshi@400,700&display=swap/);
  assert.match(face.use, /free for commercial use/);
  assert.match(face.summary, /^Satoshi is a modernist sans serif\. It suits branding\. For: Branding\.$/);
  assert.ok(find("a sans typeface for branding", bare(), 3).some((h) => h.tool === "fontshare"));
});

test("Meng To's effect recipes are pieces; its house styles and what other tools already give are not", () => {
  const skills = [
    { category: "web-design", name: "dither-background", description: "A dithered background in two inks." },
    { category: "web-design", name: "blue-cloudy-clean-modern", description: "A whole page's look." },
    { category: "web-design", name: "gsap", description: "GSAP basics." },
    { category: "3d", name: "3d-sky-rays", description: "Light shafts behind a scene." },
    { category: "game-combat", name: "combo-system", description: "A game's combat." },
  ];
  const rows = mengto(skills);
  assert.deepEqual(
    rows.map((r) => r.title),
    ["Meng To dither background", "Meng To 3d sky rays"],
  );
  assert.match(rows[0].use, /^npx skills add MengTo\/Skills --skill dither-background/);
  assert.match(rows[0].where, /agent-skills\/web-design\/dither-background$/);
  assert.deepEqual(frontMatter('---\nname: x\ndescription: "Does a thing."\n---\n# X'), { name: "x", description: "Does a thing." });
  // The kept rows carry no house style.
  assert.ok(!REMOTE.pieces.some((p) => p.tool === "mengto-skills" && /blue cloudy|landing page$/.test(p.title)));
  // One library never fills the top three alone.
  const top = find("dither", undefined, 5);
  for (const tool of new Set(top.map((h) => h.tool))) assert.ok(top.filter((h) => h.tool === tool).length <= 2, tool);
});

test("the guide's own rules are pieces: a question about what the person does is answered by a rule", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "guide-"));
  writeFileSync(
    path.join(dir, "screens.md"),
    "# Screens\n\n## 7. Flow\n- **Undo over confirm.** A reversible action gets a few seconds\n  of undo, not a dialog.\n- Every button lands on the box it names.\n",
  );
  const rules = guidePieces(dir);
  assert.deepEqual(
    rules.map((p) => p.title),
    ["Screens: Undo over confirm", "Screens: 7. Flow"],
  );
  assert.equal(rules[0].tool, OWN);
  assert.equal(rules[0].summary, "Undo over confirm. A reversible action gets a few seconds of undo, not a dialog.");
  assert.match(rules[0].use, /read .*screens\.md \(7\. Flow\)/);
  // The rule comes before an online component that only shares the word.
  const sound = {
    tool: "react-bits",
    title: "React Bits SoundUndo",
    where: "https://reactbits.dev/r/SoundUndo-TS",
    summary: "A soft rewind for undo and revert.",
    use: "npx",
  };
  const first = find("undo an edit to a group of evidence in a form", [sound, ...rules])[0];
  assert.equal(first.tool, OWN);
  assert.match(first.title, /Undo over confirm/);
  assert.deepEqual(first.met, ["undo"]);
});

test("with a brief, a piece of a tool the registry does not route for it is left out", () => {
  const work = contextOf("Register: worked in all day\nJob: review evidence and export a profile\nNeeds: form, table");
  assert.equal(fits("react-bits", work), false);
  assert.equal(fits("remotion-best-practices", work), false);
  assert.equal(fits("modern-web-guidance", work), true);
  assert.equal(fits(OWN, work), true);
  const all = [
    {
      tool: "react-bits",
      title: "React Bits SoundUndo",
      where: "https://reactbits.dev/r/SoundUndo-TS",
      summary: "A soft rewind for undo.",
      use: "npx",
    },
    { tool: "modern-web-guidance", title: "Forms: undo a change", where: "/g/forms.md#undo", summary: "Undo for a form.", use: "read" },
  ];
  assert.deepEqual(
    find("undo in a form", all)
      .map((hit) => hit.tool)
      .sort(),
    ["modern-web-guidance", "react-bits"],
  );
  assert.deepEqual(
    find("undo in a form", all, 5, work).map((hit) => hit.tool),
    ["modern-web-guidance"],
  );
  // A brief that asks for a showcase still gets it.
  assert.equal(fits("react-bits", { ...work, showcase: true }), true);
});

test("the words a request is searched by leave out its scaffolding and its questions", () => {
  assert.deepEqual(asked("preview which fields are public"), ["preview", "field", "public"]);
});

test("an answer with more of what was asked outranks one with a single rare word", async () => {
  const { find } = await import("../measure/pieces.mjs");
  // "choosing" is rare (two pieces) and weighs more than "sorts" (three); every piece has "table" and "columns".
  // By weight alone the piece with the one rare word leads; with its three words the table rule does.
  const filler = Array.from({ length: 12 }, (_, i) => ({
    tool: "x",
    title: `Table ${i}`,
    summary: `columns of figures${i < 2 ? ", one that sorts" : ""}`,
    where: `f${i}.md`,
  }));
  const all = [
    { tool: "rare", title: "Colour", summary: "audit before choosing", where: "colour.md" },
    { tool: "other", title: "Other", summary: "choosing", where: "other.md" },
    { tool: "plain", title: "Table columns", summary: "a column that sorts", where: "tables.md" },
    ...filler,
  ];
  assert.equal(find("sorting and choosing columns in a table", all, 1)[0].tool, "plain");
});
