#!/usr/bin/env node
// pomeranian: improve a product that already exists, in a handful of steps.
//
//   node improve.mjs <folder | page.html | url>           read it, and print the steps (the findings and rules go to files)
//   node improve.mjs <folder | page.html | url> --lead    run by the design lead: write PRODUCT.md, name the specialists
//   node improve.mjs <folder | page.html | url> --check   measure the change so far, axe included: what still fails, and pictures
//   node improve.mjs <folder | page.html | url> --seal    seal the reader's verdict
//   node improve.mjs <folder | page.html | url> --done    measure the result, write the proof and the hand-over
//
// The work a run does not need a model for is done here. The first call serves the project,
// reads it in a browser (measure.mjs --before) and prints everything the run needs in one
// answer: what fails, the few sections of the guide that apply (card.mjs), and the steps to a
// hand-over. It also writes the reader's brief, so the one independent read starts from a
// file and not from a prompt typed anew. --check is the only measure a run types: how much
// is measured again is the measure's own choice (what failed before goes first, and a run
// that still fails stops there). --done measures the finished page itself, so a hand-over
// never rests on a measure taken before the last change, and writes it from the files.
// A session that stops without --done is closed by the same code (hooks/hooks.json, --hook).
//
// Exit: 0; 1 when the page still fails a check or could not be measured; 2 on a usage error.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { card, markupOf } from "./card.mjs";
import { commissionLine, commissionOf, sessionCalls, sessionRecord } from "./measure/commission.mjs";
import { registryTool, route } from "./measure/routing.mjs";
import { counts, gathered } from "./measure/before.mjs";
import { isMain } from "./measure/main.mjs";
import { readLines } from "./measure/tool-use.mjs";
import { AFTER_DIR, BEFORE_DIR } from "./measure/options.mjs";
import { located, onDisk } from "./measure/serve.mjs";
import { startCheck } from "./version.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WALK = path.join(".pomeranian", "walk.mjs");
const DECISIONS = path.join(".pomeranian", "decisions.md");
const HANDOVER = path.join(".pomeranian", "handover.md");
const READER = path.join(".pomeranian", "reader.md");
const CHECKED = path.join(".pomeranian", "check.txt");
const SHOTS = path.join(".pomeranian", "shots");
const VERDICT = path.join(".pomeranian", "judge-walk.md");
const SEAL = path.join(".pomeranian", "seal.json");
const BASELINE = path.join(".pomeranian", "baseline.txt");
const CARD = path.join(".pomeranian", "rules.md");
const PRODUCT = "PRODUCT.md";
const LEAD_BRIEF = path.join(".pomeranian", "lead.md");
/** The agent that runs each design lead as its whole method (agents/pomeranian-lead-*.md). */
export const LEAD_AGENTS = { impeccable: "pomeranian-lead-impeccable", "design-taste-frontend": "pomeranian-lead-taste" };
const USAGE = "usage: node improve.mjs <folder | page.html | url> [--lead | --check | --seal | --done]";

/** The steps of the run, with the project's own commands written out. */
export const steps = (target, chosen = { tool: "impeccable", agent: LEAD_AGENTS.impeccable }) => {
  const self = `node ${path.join(HERE, "improve.mjs")} ${target}`;
  const second = chosen?.agent
    ? `2. A redesign: the design lead builds it. Start one agent, ${chosen.agent} (from the plugin: pomeranian:${chosen.agent}), with this prompt
   and nothing more:
     Read ${path.join(target, LEAD_BRIEF)} and do what it says.
   It runs ${chosen.tool}'s whole process with its own examples, and the look is its call. Do
   not build the look yourself. When it returns, check that the journey in the decisions is
   the one built, and fix only that. A fix: make it directly, with edits.`
    : `2. A redesign: ${chosen?.tool ? `the design lead (${chosen.tool}) has no agent here: load it with the Skill tool and give it the brief in ${LEAD_BRIEF} as its arguments` : "no design lead is installed: build the look yourself; the hand-over will say so"}. A fix: make it directly, with edits.`;
  return `
THE RUN, whole. What the page fails is in ${BASELINE}; the guide's sections that apply are in
${CARD}: open them when a step needs them.
1. Decide, in ${DECISIONS}, in a dozen lines. First these lines, which route the run:
     Scope: redesign, or fix (the owner asked for one specific change, or it is a correction)
     Register: worked in all day, visited, or a public page
     Job: what the person came to do, in their words
     Needs: the parts the page has (form, table, chart, dialog, map...)
   Then: who it is for, where they are, the moment. The frequent journey, action by action:
   which can disappear, be answered from what the product already has, or be done for them
   with an undo; each that remains, and why no reasonable alternative removes it. What
   works and stays: keys, names, saved choices, defaults people learned, and an owner's own
   brand, design system or PRODUCT.md.
${second}
3. Write the walk of the main journey as ${WALK} (that name), then:
     ${self} --check
   The walk presses the main action twice in a row once, and checks it acted once. The check
   measures the page with axe and saves pictures in ${SHOTS}. Look at two or three, fix
   everything it names and you see in one batch, and check again.
4. One reader who did not build it, and who changes no file. Start one agent
   (pomeranian-judge where there is one) with this prompt and nothing more:
     Read ${path.join(target, READER)} and do what it says.
5. Apply its corrections in one batch and check. If it said "not yet", ask the same reader
   once whether its blockers are closed; it answers from the changed lines.
6. ${self} --done
   It measures the final page, reads what the session did, and writes the proof and
   ${HANDOVER}. Report from that file.
`.trim();
};

/** The reader's brief: what to read, the four questions, and the form of the answer. */
export const readerBrief = (target = "<folder>") =>
  `
You are the one reader of an improvement you did not build. Change no file of the product;
your only write is ${VERDICT}. Everything you need is named here: read no guide file.

Read, in this order: ${DECISIONS} (what was meant); the product's page as it is now;
${CHECKED} (what the measure found on its walk, axe included); the pictures, before in ${BEFORE_DIR} and
now in ${SHOTS}: as loaded at each width, then the two or three states that carry the main
journey, not every picture.

The measure walked the journey in a browser: its record stands for what it covers. Open a
browser yourself only to prove a fault you suspect and it did not walk (a double press, a
key, a state it skipped), in one script.

Answer four questions, each from what you saw:
1. Is the customer's problem really easier? Count the actions of the main task before and now,
   and name any action a reasonable alternative would remove.
2. Was anything useful lost: a key, an order, a default, a name, a saved choice, a fact on screen?
3. Does the look serve this person and belong to this product? The design lead's own review
   judged its craft; you judge the outcome. A look that could belong to any product of its
   kind is a blocker on a redesign; so is one that makes the main task slower, hides what
   the person needs, or is harder to read.
4. Which corrections are worth most? Three at most, each with where it is and what to do.

Write ${VERDICT} in under 300 words. Its first line is "Verdict: ship" or "Verdict: not yet";
"not yet" is for a blocker only (the main task fails, something useful was lost, a fault a
customer would meet, a look that could belong to any product or that slows the task). Then the blockers, then the
corrections. When the file is written, seal it: node ${path.join(HERE, "improve.mjs")} ${target} --seal. A verdict changed after its seal does not count.

Asked again after fixes: answer only whether each earlier blocker is closed, from the changed
lines and the newest ${CHECKED}, rewrite the first line, and seal it again.
`.trim();

/** The project folder a target belongs to: its own for a folder or a page, this one for an address. */
export const projectOf = (target) => (onDisk(target) ? located(target).root : process.cwd());

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};
const mtime = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0);

const digest = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** The reader's verdict file, sealed: its name and a hash of its text, so a later edit shows. */
export function seal(project) {
  const judgeFile = readdirSync(path.join(project, ".pomeranian")).find((name) => /^judge.*\.md$/.test(name));
  if (!judgeFile) return null;
  const record = { file: judgeFile, sha256: digest(path.join(project, ".pomeranian", judgeFile)), at: new Date().toISOString() };
  writeFileSync(path.join(project, SEAL), `${JSON.stringify(record, null, 1)}\n`);
  return record;
}

/** "sealed", "changed after its seal" or "not sealed", for the verdict file `judgeFile`. */
export function sealState(project, judgeFile) {
  const record = readJson(path.join(project, SEAL));
  if (!record || record.file !== judgeFile) return "not sealed";
  return record.sha256 === digest(path.join(project, ".pomeranian", judgeFile)) ? "sealed" : "changed after its seal";
}

/** The newest change to a file of the product itself: the run's own folder and written notes (DESIGN.md, a README) left out. */
function lastChange(project) {
  let newest = 0;
  for (const entry of readdirSync(project, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules" || /\.(md|txt)$/i.test(entry.name)) continue;
    const file = path.join(project, entry.name);
    newest = Math.max(newest, entry.isDirectory() ? lastChange(file) : mtime(file));
  }
  return newest;
}

/** The walk the run wrote: ${WALK}, or one written under another name in .pomeranian; null when none. */
export function walkOf(project) {
  if (existsSync(path.join(project, WALK))) return WALK;
  const dir = path.join(project, ".pomeranian");
  const other = existsSync(dir) ? readdirSync(dir).find((name) => /walk.*\.mjs$|\.walk\.mjs$/.test(name)) : null;
  return other ? path.join(".pomeranian", other) : null;
}

/** "fix" when the decisions say the run is a fix, else "redesign". */
export function scopeOf(project) {
  const file = path.join(project, DECISIONS);
  const line = existsSync(file) ? readFileSync(file, "utf8").match(/^\W*Scope:?\**\s*(\w+)/im)?.[1] : null;
  return /^fix/i.test(line ?? "") ? "fix" : "redesign";
}

/**
 * The hand-over as text, from what the run left in `project`: the two measures, the reader's
 * answer and the decisions. What was not done is said, never left out.
 */
export function handover(project, now = new Date(), measuredNow = true, found = undefined) {
  const [was, final] = [BEFORE_DIR, AFTER_DIR].map((dir) => readJson(path.join(project, dir, "report.json")));
  // A report left by an earlier run says nothing about the page as it is now.
  const is = measuredNow ? final : null;
  const row = (label, key) => `- ${label}: ${was ? counts(was.report)[key] : "not read"} → ${is ? counts(is.report)[key] : "not measured"}`;
  const judgeFile = readdirSync(path.join(project, ".pomeranian")).find((name) => /^judge.*\.md$/.test(name));
  const judge = judgeFile ? path.join(project, ".pomeranian", judgeFile) : null;
  const verdict = judge
    ? (readFileSync(judge, "utf8")
        .match(/^Verdict:\s*(.+)$/im)?.[1]
        .trim() ?? "no verdict line")
    : null;
  const walked = walkOf(project);
  const sealed = judge ? sealState(project, judgeFile) : null;
  // What the session did with its design lead; undefined when no one asked (a unit's own call).
  const lead = found === undefined ? null : commissionLine(found, scopeOf(project));
  const axeUnread = is && gathered(is.report, "warn").some(({ key }) => key === "axe was asked for and not run");
  const open = [
    !is &&
      "the final page could not be measured by this command: the numbers after the arrow are missing, and nothing here says the page passes",
    !was && "no baseline was taken, so there is no before to compare with",
    !walked && `no walk was written (${WALK}): only the page as loaded was measured`,
    walked && walked !== WALK && `the walk was written as ${walked}, not ${WALK}: it was found and used`,
    !judge && "no independent reader read it",
    judge &&
      lastChange(project) > mtime(judge) &&
      "the product changed after the reader's answer: the verdict is on the page before those changes",
    !existsSync(path.join(project, DECISIONS)) && `no decisions were written (${DECISIONS})`,
    lead?.gap && lead.line,
    axeUnread && "axe could not run on the final page: its accessibility is unverified",
    sealed && sealed !== "sealed" && `the reader's verdict is ${sealed}: it does not count`,
  ].filter(Boolean);
  return [
    `# Hand-over, ${now.toISOString().slice(0, 16).replace("T", " ")} UTC`,
    "",
    is ? "Measured on the final page, by this command:" : "The final page was NOT measured:",
    row("failing checks", "fail"),
    row("warnings", "warn"),
    row("borrowed parts", "borrowed"),
    "",
    `The reader: ${verdict ? `${verdict} (${path.relative(project, judge)}, ${sealed})` : "none"}`,
    ...(lead ? [`The design lead: ${lead.line}`] : []),
    `The decisions: ${existsSync(path.join(project, DECISIONS)) ? DECISIONS : "none written"}`,
    `The proof, to open or share: ${is && existsSync(path.join(project, AFTER_DIR, "proof.html")) ? path.join(AFTER_DIR, "proof.html") : "not written"}`,
    "",
    open.length ? `Not done or not verified:\n${open.map((line) => `- ${line}`).join("\n")}` : "Nothing was left unverified.",
  ].join("\n");
}

/** Runs the measure on `target` with `flags`, from the project: what it printed, and its exit status (null when it could not start). */
function measured(target, flags) {
  const ran = spawnSync(process.execPath, [path.join(HERE, "measure.mjs"), target, ...flags], {
    encoding: "utf8",
    cwd: projectOf(target),
    maxBuffer: 1 << 26,
  });
  return { text: `${ran.stdout ?? ""}${ran.stderr ?? ""}`.trim(), status: ran.error ? null : ran.status };
}

/** True when `file` was written at or after `since`: the report of this run, not one left by an earlier one. */
const fresh = (file, since) => mtime(file) >= since;

/** The first call: the baseline, the card, the steps, and the reader's brief on disk. */
function begin(target, named, project) {
  const since = Date.now() - 1000;
  const before = measured(named, ["--before", "--axe"]);
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  writeFileSync(path.join(project, READER), `${readerBrief(named)}\n`);
  const read = fresh(path.join(project, BEFORE_DIR, "report.json"), since);
  const head = read
    ? before.text
    : `The product could not be read in a browser (measure exit ${before.status ?? "none"}); there is no baseline, and the hand-over will say so.\n${before.text}`;
  // The findings and the rules go to files: a long answer is read in part, and the steps are what must be read.
  writeFileSync(path.join(project, BASELINE), `${head}\n`);
  writeFileSync(path.join(project, CARD), `${card(markupOf(target))}\n`);
  const chosen = leadFor(markupOf(target));
  writeFileSync(path.join(project, LEAD_BRIEF), `${leadBrief(named, chosen?.tool)}\n`);
  const failing = read ? counts(readJson(path.join(project, BEFORE_DIR, "report.json")).report).fail : null;
  const summary = read ? `The page as it is: ${failing} failing check${failing === 1 ? "" : "s"} (${BASELINE}).` : head.split("\n")[0];
  console.log([summary, "", steps(named, chosen)].join("\n"));
  return read ? 0 : 1;
}

const MARK = "<!-- pomeranian: this product's context for its design lead, from .pomeranian/decisions.md -->";
const [START, END] = ["<!-- pomeranian:start -->", "<!-- pomeranian:end -->"];

/**
 * PRODUCT.md with the run's decisions in it. One the owner wrote is kept: the decisions go in a
 * marked section of their own, replaced on a later run. One this command wrote is rewritten.
 */
export function productFile(existing, decisions) {
  if (!existing || existing.startsWith(MARK)) return `${MARK}\n# Product\n\n${decisions.trim()}\n`;
  const section = `${START}\n## This change (from the run's decisions; the rest of this file is the owner's)\n\n${decisions.trim()}\n${END}`;
  const at = existing.indexOf(START);
  const end = existing.indexOf(END);
  if (at >= 0 && end > at) return `${existing.slice(0, at)}${section}${existing.slice(end + END.length)}`;
  return `${existing.trimEnd()}\n\n${section}\n`;
}

/** The lead, the contributors and what the lead's own process covers, from the router's rows. */
export function team(rows) {
  const card = (row) => registryTool(row.tool) ?? {};
  const covered = (row) => card(row).role === "refine" || /^every /.test(String(row.why));
  const leadRow = rows.find((row) => card(row).stage === "direction" && row.installed && !/critique/i.test(row.part));
  const missing = rows.find((row) => card(row).stage === "direction" && !row.installed);
  const byPart = new Map();
  for (const row of rows)
    if (row.installed && card(row).stage !== "direction" && !covered(row) && !byPart.has(row.part)) byPart.set(row.part, row);
  return {
    lead: leadRow ?? null,
    missing: leadRow ? null : (missing ?? null),
    contributors: [...byPart.values()],
    covered: rows.filter((row) => row.installed && covered(row)).map((row) => row.tool),
  };
}

/** The commission: the whole assignment, in words that leave the lead its own process and its own look. */
export const commission = (lead, target) =>
  `Redesign ${target} for the people in ${PRODUCT}. The whole assignment is yours, run your own way: your own discovery and alternatives, the direction, the build in place, and your own refinement and review. Nobody is here to answer: take your unattended path and decide. Keep what ${PRODUCT} says stays, and the journey it sets; the look, the type, the colour and the composition are yours.`;

/** The router's design lead for an existing product, from what its markup shows; its agent when it has one. */
export function leadFor(markup = "") {
  const needs = [
    /<form\b|<input\b/i.test(markup) && "form",
    /<table\b/i.test(markup) && "table",
    /<canvas\b|<svg\b[^>]*chart/i.test(markup) && "chart",
    /<dialog\b/i.test(markup) && "dialog",
  ].filter(Boolean);
  const { lead: row } = team(route(`- **Needs:** ${needs.join(", ")}\nAn existing product, redesigned.`).tools);
  return row ? { tool: row.tool, agent: LEAD_AGENTS[row.tool] ?? null } : null;
}

/** The lead's brief: PRODUCT.md written first, then the whole assignment in the lead's own way. */
export const leadBrief = (target, tool) =>
  `
You are the design lead for ${target}${tool ? `, and ${tool} is your method` : ""}.
1. Run: node ${path.join(HERE, "improve.mjs")} ${target} --lead
   It writes the product's context, from Pomeranian's decisions, into ${PRODUCT}, and names
   the specialists this product's parts call for.
2. ${commission(tool, target)}
   Use your method's own examples and its dealing step; never settle on the first idea.
3. Each effect, motion or component you choose: node ${path.join(HERE, "route.mjs")} --find "<it, in plain words>"
   names the exact piece in the installed tools, with how to use it; build from that piece,
   restyled to your direction. A specialist --lead named is loaded with the Skill tool when
   its part comes up and your method has not covered it.
4. Return in under 200 words: the direction and the alternatives it beat, the files you
   changed, and anything in the journey you did not build.
`.trim();

/** --lead, run by the lead: PRODUCT.md written from the decisions, the specialists for this product named. */
function lead(named, project) {
  const file = path.join(project, DECISIONS);
  if (!existsSync(file)) {
    console.log(`Write ${DECISIONS} first (step 1): the lead is routed from it.`);
    return 1;
  }
  if (scopeOf(project) === "fix") {
    console.log("The decisions say this run is a fix: make it directly, with edits. No lead is commissioned.");
    return 0;
  }
  const decisions = readFileSync(file, "utf8");
  const { missing, contributors, covered } = team(route(`${decisions}\nAn existing product, redesigned.`).tools);
  const productPath = path.join(project, PRODUCT);
  writeFileSync(productPath, productFile(existsSync(productPath) ? readFileSync(productPath, "utf8") : "", decisions));
  const lines = [`${PRODUCT} now carries the decisions; an owner's own text in it is kept.`, ""];
  if (missing) lines.push(`No design lead is installed (the router names ${missing.tool}; install: route.mjs --tool ${missing.tool}).`);
  if (contributors.length) {
    lines.push("", "SPECIALISTS, each when its part comes up and the lead has not already covered it:");
    for (const c of contributors) lines.push(`- ${c.part}: ${c.tool} — ${String(c.why).split(" | ")[0]}`);
  }
  if (covered.length)
    lines.push("", `The lead's own process covers ${covered.join(", ")}: call one only for a finding its review left open.`);
  console.log(lines.join("\n"));
  return 0;
}

/** A check during the work: the walk when there is one, pictures kept, the answer kept for the reader. */
function check(named, project) {
  const walk = walkOf(project) ? ["--steps", walkOf(project)] : [];
  const ran = measured(named, [...walk, "--axe", "--shots", SHOTS]);
  const note = walk.length ? "" : `\nNo walk yet (${WALK}): only the page as loaded was measured.`;
  const text = `${ran.text}${note}\nPictures: ${SHOTS}/`;
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  writeFileSync(path.join(project, CHECKED), `${text}\n`);
  console.log(text);
  return ran.status === 0 ? 0 : 1;
}

/** The closing call: the final measure, the proof and the hand-over. Returns 1 when the page fails or was not measured. */
export function close(named, project, log = console.log, transcript = sessionRecord(process.cwd())) {
  const since = Date.now() - 1000;
  const walk = walkOf(project) ? ["--steps", walkOf(project)] : [];
  const ran = measured(named, ["--after", "--axe", ...walk]);
  const report = path.join(project, AFTER_DIR, "report.json");
  // Measured means this run wrote the report and the page answered: a page that did not load
  // fails one check and warns of nothing, which would read as an improvement.
  const loaded = (file) => !gathered(readJson(file)?.report ?? {}, "fail").some(({ key }) => key === "page did not load");
  const measuredNow = ran.status !== null && ran.status < 2 && fresh(report, since) && loaded(report);
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  const calls = sessionCalls(transcript);
  const found = calls ? commissionOf(calls) : null;
  const text = handover(project, new Date(), measuredNow, found);
  writeFileSync(path.join(project, HANDOVER), `${text}\n`);
  log(`${ran.text}\n\n${text}`);
  // Done means measured clean and a sealed "ship" from the reader on the page as it is now.
  const judgeFile = readdirSync(path.join(project, ".pomeranian")).find((name) => /^judge.*\.md$/.test(name));
  const judge = judgeFile && path.join(project, ".pomeranian", judgeFile);
  const shipped =
    judge &&
    /^Verdict:\s*ship\b/im.test(readFileSync(judge, "utf8")) &&
    sealState(project, judgeFile) === "sealed" &&
    lastChange(project) <= mtime(judge);
  // A known gap in the lead's part fails the run; a record that could not be found is said, not failed.
  const leadGap = scopeOf(project) === "redesign" && found && commissionLine(found).gap;
  return measuredNow && !counts(readJson(report).report).fail && shipped && !leadGap ? 0 : 1;
}

/** The shell commands a transcript line ran: a file read, or the guide's own text, is not one. */
function commandsOf(line) {
  try {
    const content = JSON.parse(line).message?.content;
    if (!Array.isArray(content)) return [];
    return content.filter((part) => part.type === "tool_use" && part.name === "Bash").map((part) => String(part.input?.command ?? ""));
  } catch {
    return [];
  }
}

/** The target of the last improve.mjs command a session ran, or null. */
export function improving(lines) {
  let target = null;
  for (const command of lines.flatMap(commandsOf)) {
    for (const [, quoted, bare] of command.matchAll(/\bnode\s+[^\s"';&|]*improve\.mjs\s+(?:"([^"]+)"|([^\s"';&|<]+))/g)) {
      const found = quoted ?? bare;
      if (found && !found.startsWith("--")) target = found;
    }
  }
  return target;
}

/**
 * The Stop hook: a session that improved a product and is ending without a hand-over newer
 * than its last change gets one written here, by code, and is told once to report from it.
 */
function hook() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return 0;
  }
  if (input.stop_hook_active || !input.transcript_path || !existsSync(input.transcript_path)) return 0;
  const target = improving(readLines(input.transcript_path));
  if (!target) return 0;
  const named = onDisk(target) ? path.resolve(input.cwd ?? ".", target) : target;
  const project = onDisk(named) ? located(named).root : path.resolve(input.cwd ?? ".");
  if (!existsSync(path.join(project, BEFORE_DIR)) || mtime(path.join(project, HANDOVER)) >= lastChange(project)) return 0;
  let text = "";
  close(named, project, (line) => (text = line), input.transcript_path);
  const reason = `Pomeranian closed the run: ${HANDOVER} was written just now, from a measure of the page as it is. Report from it, in a few lines, and stop.\n\n${text.slice(text.indexOf("# Hand-over"))}`;
  console.log(JSON.stringify({ decision: "block", reason }));
  return 0;
}

function main(argv) {
  if (argv.includes("--hook")) return hook();
  const target = argv.find((arg) => !arg.startsWith("--"));
  if (!target) {
    console.error(USAGE);
    return 2;
  }
  // An address stays as typed; a folder is named whole, so each later command finds it from anywhere.
  const named = onDisk(target) ? path.resolve(target) : target;
  const project = projectOf(target);
  if (!startCheck(project)) return 2;
  if (argv.includes("--seal")) {
    const record = seal(project);
    console.log(record ? `Sealed ${record.file} (${record.sha256.slice(0, 12)}).` : "No judge file in .pomeranian to seal.");
    return record ? 0 : 1;
  }
  if (argv.includes("--done")) return close(named, project);
  if (argv.includes("--lead")) return lead(named, project);
  if (argv.includes("--check")) return check(named, project);
  return begin(target, named, project);
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
