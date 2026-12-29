// pomeranian: what a run is told before it spends anything. Three faults cost a whole
// rebuild when they are found at the end: a look invented beside one that exists, a means
// the brief withheld, and many screens built before anyone saw the first. Each is named
// here, at the start, from the brief's own lines and the project's files.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { draftHouse, hasHouse, houseOf } from "../house.mjs";
import { readBrief, registryTool } from "./routing.mjs";

const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
// Past this many screens, the system and the first few are shown before the rest is built.
export const CHECKPOINT_PAST = 3;

/** How many screens the brief's Screens line opens with ("17 slides", "one page"), or null: a count is a number and its noun. */
export function screenCount(screens = "") {
  const first = /^\W*(\d{1,3}|[a-z]+)\s+(screens?|slides?|pages?|views?|steps?)\b/i.exec(screens)?.[1]?.toLowerCase();
  if (!first) return null;
  const count = /^\d+$/.test(first) ? Number(first) : (COUNT[first] ?? null);
  // "404 page" is a page's name, not four hundred of them.
  return count && count <= 200 ? count : null;
}

/** The house line: what exists to build on, or that nothing was found. */
function houseNote(house, fields) {
  const named = fields.reference && !/^none\b/i.test(fields.reference);
  const parts = [
    house.references.length && `template and brand files ${house.references.join(", ")}`,
    house.files.includes("DESIGN.md") && "DESIGN.md",
    house.faces.length && `faces ${house.faces.map(([face]) => face).join(", ")}`,
    house.colours.length && `${house.colours.length} colour tokens`,
  ].filter(Boolean);
  // A design file with nothing built on it is a draft, unless the brief names it as the look to match.
  if (draftHouse(house) && !(named && /DESIGN\.md|\b(final|approved|locked)\b/i.test(fields.reference)))
    return "House: DESIGN.md is here with nothing built on it yet, so it is a draft, not a house. Deal the directions with it as one of them, build on the strongest, and say in the hand-over which that was and what of the draft was kept. It becomes the house when the brief's Reference line names it as final.";
  // What exists was said yes to: another look competes with it, and never replaces it unseen.
  if (hasHouse(house))
    return `House: found (${parts.join("; ")}). Build on it. Where the brief asks for another look, the house improved is still one of the directions: a new one is built only when it beats what is there, the hand-over's first line says which won, and the other is an open decision. A second look beside the house on one screen is a blocker.`;
  if (named) return "House: none in the project; the brief's Reference is the look to match.";
  return "House: none found in the project and no Reference in the brief, so the direction is dealt new. Say so first in the hand-over: if a template exists, it was not here.";
}

/**
 * The brief's Means line, as written: what it withholds caps the look. It is shown, never
 * interpreted here, since "no image generation needed" and "no image generation" differ by a word.
 */
function capNotes(fields) {
  const means = (fields.means ?? "").trim();
  if (!means)
    return [
      "Capped: the brief's Means line is empty, so installs, network and image generation count as refused. Fill it, or say first in the hand-over what was capped.",
    ];
  return [
    `Means: ${String(means).replace(/[.\s]*$/, "")}. What it withholds (installs, network, image generation) caps the look: the hand-over opens with it. A withheld tool is never replaced by a picture or a scene written by hand: use the routed tool the Means still allows, and name the one that would lift the look.`,
  ];
}

/**
 * The bar the brief names, and the first screen a showcase owes. The category's own look is
 * its average, kept out; the bar is its best, so a direction like it is always weighed.
 */
function barNotes(fields) {
  const bar = (fields.bar ?? fields["the bar"] ?? "").trim();
  const showcase = /showcase/i.test((fields.register ?? "").replace(/\(.*$/, ""));
  return [
    bar &&
      !/^(none|<)/i.test(bar) &&
      `Bar: ${bar.replace(/[.\s]+$/, "")}. One direction meets it in kind (its ground, its scale, how its picture fills the screen), and that look is never set aside as the category's own. A direction's idea and pictures come from this subject's own world: one seeded from another field is drawn again.`,
    showcase &&
      "Showcase: the first screen leads with the world edge to edge; a picture in a box beside the words is a finding unless the brief asks for one.",
  ].filter(Boolean);
}

/** The checkpoint line for work of many screens, unless the brief says the look was already approved. */
function checkpointNote(fields) {
  const count = screenCount(fields.screens);
  if (!count || count <= CHECKPOINT_PAST || /\b(approved|skip|none)\b/i.test(fields.checkpoint ?? "")) return [];
  return [
    `Checkpoint: ${count} screens. Build the system and the first ${CHECKPOINT_PAST}, then hand over with stopped_by: "checkpoint". After the look, the rest can go to parallel fresh builders, each given DESIGN.md and its own screens.`,
  ];
}

/**
 * The run's size, said once in the route as information: what a page and a component usually
 * take, how far this run is, and when a fresh builder pays. Never a limit: nothing stops on it.
 */
export function budgetNote({ page, component }, minutes, measures) {
  return `Budget, never a limit: a page usually takes about ${page.minutes} minutes and ${page.measures} measures, one component ${component.minutes} and ${component.measures}. So far: ${minutes} min since the brief, ${measures} measure(s). A fresh builder pays from about three separate screens after the checkpoint; a repair is cheaper where the build's context is.`;
}

/** The lines a run reads first, from the brief's fields and the project's house. */
/**
 * The names on the brief's Tools line ("motion: gsap-core (the scroll story); charts: floor")
 * that are no tool the router knows: said, since such a choice is neither routed nor checked.
 */
export function toolNotes(fields) {
  const unknown = String(fields.tools ?? "")
    .split(/[;\n]/)
    .map((part) => /^[^:]+:\s*([^(,]+)/.exec(part)?.[1]?.trim() ?? "")
    .filter((name) => name && name.split(/\s+/).length <= 3 && !/^(the )?floor$|^none$/i.test(name) && !registryTool(name));
  return unknown.length
    ? [
        `  The brief's Tools line names ${unknown.map((name) => `"${name}"`).join(", ")}: no tool this router knows, so not routed or checked. Use the registry's name (route.mjs --tool <part> lists them), or say in the hand-over why it was used.`,
      ]
    : [];
}

export function startNotes(fields, house) {
  return [houseNote(house, fields), ...capNotes(fields), ...barNotes(fields), ...checkpointNote(fields), ...toolNotes(fields)];
}

const BRIEFS = [".pomeranian/BRIEF.md", ".pomeranian/brief.md", "BRIEF.md", "brief.md"];

/** The start notes of the project in `folder`, from its brief; none when it has no brief. Never throws. */
export function briefNotes(folder) {
  try {
    const brief = BRIEFS.map((name) => path.join(folder, name)).find((file) => existsSync(file));
    // Once a build is being measured, the files it wrote are no evidence of a house: only the brief's lines are read.
    const fields = brief ? readBrief(readFileSync(brief, "utf8")) : {};
    // A brief of this skill has its Asked and Screens lines; any other brief.md is not ours to read.
    return fields.asked && fields.screens ? startNotes(fields, houseOf(folder)).slice(1) : [];
  } catch {
    return [];
  }
}

/**
 * With a brief of many screens, the look is shown at a checkpoint before the rest is built.
 * Only a new product handed over as "ship" is refused for skipping it: a stop for a limit or
 * no progress, an existing product, an evaluation and a quick or layout pass are not.
 */
export function checkpointProblems(result, briefText, existing = false) {
  const fields = readBrief(briefText ?? "");
  const light = /effort\W+(quick|layout)\b/i.test(briefText ?? "");
  if (!checkpointNote(fields).length || result.stopped_by !== "ship" || result.mode === "evaluate" || existing || light) return [];
  return [
    `the brief has ${screenCount(fields.screens)} screens and no checkpoint was shown: hand over the system and the first ${CHECKPOINT_PAST} with stopped_by "checkpoint", and build the rest once the brief's Checkpoint line says approved`,
  ];
}
