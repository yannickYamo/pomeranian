// pomeranian: the design lead, for a new build and an existing product alike. Pomeranian keeps
// the person, the screens, the journey and the proof; the look is the lead's, made by one agent
// that has its tool (Impeccable or Taste) preloaded and runs it whole. This module routes the
// lead, writes its brief and the product's context, and says how to start it.
import { noted } from "./journal.mjs";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gathered } from "./before.mjs";
import { registryTool } from "./routing.mjs";
import { VERSION } from "../version.mjs";

const SCRIPTS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const LEAD_AGENTS = { impeccable: "pomeranian-lead-impeccable", "design-taste-frontend": "pomeranian-lead-taste" };
export const LEAD_BRIEF = path.join(".pomeranian", "lead.md");
export const LEAD_RECORD = path.join(".pomeranian", "lead.json");
export const PRODUCT = "PRODUCT.md";

const MARK = "<!-- pomeranian: this product's context for its design lead, from the run's brief or decisions -->";
const [START, END] = ["<!-- pomeranian:start -->", "<!-- pomeranian:end -->"];

/**
 * PRODUCT.md with the run's brief or decisions in it. One the owner wrote is kept: the run's
 * words go in a marked section of their own, replaced on a later run. One written here is rewritten.
 */
export function productFile(existing, decisions) {
  if (!existing || existing.startsWith("<!-- pomeranian: this product's context")) return `${MARK}\n# Product\n\n${decisions.trim()}\n`;
  const section = `${START}\n## This change (from the run's decisions; the rest of this file is the owner's)\n\n${decisions.trim()}\n${END}`;
  const at = existing.indexOf(START);
  const end = existing.indexOf(END);
  if (at >= 0 && end > at) return `${existing.slice(0, at)}${section}${existing.slice(end + END.length)}`;
  return `${existing.trimEnd()}\n\n${section}\n`;
}

/**
 * The lead, the contributors and what the lead's own process covers, from the router's rows. A
 * new public page is led by Taste, which deals a page's direction; anything else by the first
 * direction tool installed.
 */
export function team(rows, surface = "") {
  const card = (row) => registryTool(row.tool) ?? {};
  const covered = (row) => card(row).role === "refine" || /^every /.test(String(row.why));
  // Only a tool that sets the system can lead; another direction guide (a reference, open
  // names and ideas) is one of the lead's specialists.
  // A system tool critiquing instead (Taste on a product) runs in the review, not here.
  const system = (row) => card(row).stage === "direction" && card(row).part === "system";
  const leading = (row) => system(row) && !/critique/i.test(row.part);
  const leads = rows.filter((row) => leading(row) && row.installed);
  const leadRow = (surface === "public page" && leads.find((row) => row.tool === "design-taste-frontend")) || leads[0];
  const missing = rows.find((row) => leading(row) && !row.installed);
  const byPart = new Map();
  for (const row of rows) if (row.installed && !system(row) && !covered(row) && !byPart.has(row.part)) byPart.set(row.part, row);
  return {
    lead: leadRow ?? null,
    missing: leadRow ? null : (missing ?? null),
    contributors: [...byPart.values()],
    covered: rows.filter((row) => row.installed && covered(row)).map((row) => row.tool),
  };
}

/** The project a brief belongs to: the folder holding it, or the one above `.pomeranian/`. */
export function briefProject(brief) {
  const dir = path.dirname(path.resolve(brief));
  return path.basename(dir) === ".pomeranian" ? path.dirname(dir) : dir;
}

/** The lead chosen from a team: its tool, and its agent when one ships. */
export const chosenOf = (row) => (row ? { tool: row.tool, agent: LEAD_AGENTS[row.tool] ?? null } : null);

/** The commission: the whole assignment, in words that leave the lead its own process and its own look. */
export const commission = (lead, target, build = false) =>
  `${build ? "Design and build" : "Redesign"} ${target} for the people in ${PRODUCT}. The whole assignment is yours, run your own way: your own discovery and alternatives, the direction, the build${build ? "" : " in place"}, and your own refinement and review. Nobody is here to answer: take your unattended path and decide. Keep what ${PRODUCT} says stays, and the ${build ? "screens, what each leads with, and the journey" : "journey"} it sets; the look, the type, the colour and the composition are yours.`;

/** The specialists a team names, one line each. */
const specialists = ({ contributors = [], covered = [] }) => [
  // A part with a choice names every option: the first alone would read as the one to use.
  ...contributors.map((c) =>
    c.options?.length
      ? `   - ${c.part}: one of ${c.options.join(", ")}, the one this product's world calls for (its card: route.mjs --tool <id>)`
      : `   - ${c.part}: ${c.tool} (${String(c.why).split(" | ")[0]})`,
  ),
  ...(covered.length ? [`   Your own process covers ${covered.join(", ")}: call one only for a finding your review left open.`] : []),
];

/**
 * The lead's brief: what to read (the brief or the decisions, which PRODUCT.md now carries), the
 * specialists the product's parts call for, and the whole assignment in its own way.
 */
export function leadBrief(target, tool, { brief, contributors = [], covered = [], build = false } = {}) {
  return [
    `You are the design lead for ${target}${tool ? `, and ${tool} is your method` : ""}.`,
    `1. Read ${brief}: who it is for, ${build ? "the screens, what each leads with and hides, " : "what stays, "}and the`,
    `   journey; ${PRODUCT} carries it. The specialists its parts call for:`,
    ...specialists({ contributors, covered }),
    `2. ${commission(tool, target, build)}`,
    "   Use your method's own examples and its dealing step; never settle on the first idea.",
    `3. Each effect, motion or component you choose: node ${path.join(SCRIPTS, "route.mjs")} --find "<it, in plain words>"`,
    "   names the exact piece in the installed tools, with how to use it; build from that piece,",
    "   restyled to your direction. A specialist is loaded with the Skill tool when its part comes",
    "   up and your method has not covered it.",
    "4. Return in under 200 words: the direction and the alternatives it beat, the files you",
    `   ${build ? "made" : "changed"}, and anything in the journey you did not build.`,
  ].join("\n");
}

/**
 * The one hand-off, on both paths, made once the customer and the journey are written: the
 * routing's lead and specialists, PRODUCT.md and the lead's brief written, and the lines that
 * start the lead. `briefFile` is the brief (a new build) or the decisions (an existing product).
 */
export function handOver(routing, project, briefFile, text, build) {
  const crew = team(routing.tools, routing.surface);
  const missing = crew.missing ? ` (the router names ${crew.missing.tool}; install: route.mjs --tool ${crew.missing.tool})` : "";
  if (!crew.lead) return `THE LOOK: ${startLead(project, null, build)}${missing}`;
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  const product = path.join(project, PRODUCT);
  writeFileSync(product, productFile(existsSync(product) ? readFileSync(product, "utf8") : "", text));
  const brief = { brief: path.resolve(briefFile), contributors: crew.contributors, covered: crew.covered, build };
  writeFileSync(path.join(project, LEAD_BRIEF), `${leadBrief(project, crew.lead.tool, brief)}\n`);
  // Which lead was routed and when, and nothing of the run's content: read when the session's own record is not there.
  writeFileSync(
    path.join(project, LEAD_RECORD),
    `${JSON.stringify({ at: new Date().toISOString(), lead: crew.lead.tool, version: VERSION }, null, 1)}\n`,
  );
  noted(project, "lead", { lead: crew.lead.tool });
  return `THE LOOK: the design lead builds it.\n${startLead(project, chosenOf(crew.lead), build)}`;
}

/** An existing product's baseline as the router takes it, from its --before measure; null when it was never read. */
export function beforeOf(project) {
  try {
    const { counts, report } = JSON.parse(readFileSync(path.join(project, ".pomeranian", "before", "report.json"), "utf8"));
    return { counts, findings: [...gathered(report, "fail"), ...gathered(report, "warn")].map(({ key }) => key) };
  } catch {
    return null;
  }
}

/** How the session hands the look to the lead: the agent and its one-line prompt, or what stands in. */
export function startLead(project, chosen, build = false) {
  const journey = build ? "the screens and the journey in the brief are the ones" : "the journey in the decisions is the one";
  if (chosen?.agent)
    return [
      `Start one agent, pomeranian:${chosen.agent} (${chosen.agent} if installed bare), with only this prompt:`,
      `  Read ${path.join(project, LEAD_BRIEF)} and do what it says.`,
      `It runs ${chosen.tool} whole and the look is its call: do not build the look yourself. When it`,
      `returns, check that ${journey} built, with a walk whose every moment ends in shows()`,
      `(optional/verify.md), and fix only that.`,
    ].join("\n");
  if (chosen?.tool)
    return `The design lead (${chosen.tool}) has no agent here: load it with the Skill tool and give it ${LEAD_BRIEF} as its arguments.`;
  return "No design lead is installed: build the look yourself from the customer's world; the hand-over will say so.";
}
