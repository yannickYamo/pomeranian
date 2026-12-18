#!/usr/bin/env node
// pomeranian: the rules that apply to one job, cut from the guide and printed together.
//
//   node card.mjs <folder | page.html>
//
// The guide is a library; a job needs a few of its sections. Reading whole files puts tens of
// thousands of words in front of every later turn of a run. This prints only the sections an
// existing product's improvement uses, and adds the form, table and dialog sections when the
// page has one. Nothing is rewritten here: each section is the guide's own text, named by
// its file and heading, so the guide stays the one place a rule is written.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./measure/main.mjs";
import { located, onDisk } from "./measure/serve.mjs";

const GUIDE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

// Every improvement of an existing product: the first screen, recovery, states, widths; the
// look's register; the customer; delight without motion; how a walk is written.
const ALWAYS = [
  ["references/customer.md", "1."],
  ["references/screens.md", "1."],
  ["references/screens.md", "7."],
  ["references/screens.md", "8."],
  ["references/screens.md", "15."],
  ["references/look.md", "1."],
  ["references/look.md", "2."],
  ["references/look.md", "3."],
  ["references/look.md", "7."],
  ["references/look.md", "9."],
  ["references/delight.md", "1."],
  ["references/delight.md", "2."],
  ["optional/verify.md", "The steps file"],
];
// Added when the page's own markup shows the part.
const WHEN = [
  {
    has: /<form\b|<input\b|<select\b|<textarea\b/i,
    sections: [
      ["references/forms-and-tables.md", "2."],
      ["references/forms-and-tables.md", "4."],
    ],
  },
  { has: /<table\b|role=["']grid["']/i, sections: [["references/forms-and-tables.md", "3."]] },
  { has: /<dialog\b|role=["'](alert)?dialog["']/i, sections: [["references/screens.md", "14."]] },
];

/** The text of the section of `text` whose `## ` heading starts with `start`, heading included; "" when absent. */
export function section(text, start) {
  const lines = text.split("\n");
  const from = lines.findIndex((line) => line.startsWith(`## ${start}`));
  if (from < 0) return "";
  const next = lines.findIndex((line, i) => i > from && line.startsWith("## "));
  return lines
    .slice(from, next < 0 ? undefined : next)
    .join("\n")
    .trimEnd();
}

/** The sections a page with this markup needs, as [file, heading start] pairs, each once. */
export function sectionsFor(markup = "") {
  const picked = [...ALWAYS, ...WHEN.filter(({ has }) => has.test(markup)).flatMap(({ sections }) => sections)];
  return picked.filter(([file, start], i) => picked.findIndex(([f, s]) => f === file && s === start) === i);
}

/** The card as text: each section under the file it comes from. A section the guide no longer has is named, never skipped silently. */
export function card(markup = "", guide = GUIDE) {
  return sectionsFor(markup)
    .map(([file, start]) => {
      const text = section(readFileSync(path.join(guide, file), "utf8"), start);
      return text ? `[${file}]\n${text}` : `[${file}] section "${start}" was not found in the guide`;
    })
    .join("\n\n");
}

/** The markup of the page `target` names, or "" for an address or a missing file. */
export function markupOf(target) {
  if (!onDisk(target)) return "";
  const { root, page } = located(target);
  const file = path.join(root, page);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

if (isMain(import.meta.url)) console.log(card(markupOf(process.argv[2])));
