#!/usr/bin/env node
// pomeranian: improve a product that already exists, in a handful of steps.
//
//   node improve.mjs <folder | page.html | url>           read it, and print the steps (the findings and rules go to files)
//   node improve.mjs <folder | page.html | url> --lead    after the decisions: route the design lead once, write its brief, print the agent to start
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
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { card, markupOf } from "./card.mjs";
import { commissionLine, commissionOf, sessionCalls, sessionRecord } from "./measure/commission.mjs";
import { route } from "./measure/routing.mjs";
import { LEAD_AGENTS, PRODUCT, beforeOf, commission, handOver, productFile, team } from "./measure/lead.mjs";
import { counts, gathered } from "./measure/before.mjs";
import { isMain, quoted } from "./measure/main.mjs";

export { quoted };
import { readLines } from "./measure/tool-use.mjs";
import { AFTER_DIR, BEFORE_DIR } from "./measure/options.mjs";
import { journal, JOURNAL, noted, told } from "./measure/journal.mjs";
import { addressOf, located, onDisk } from "./measure/serve.mjs";
import { startCheck } from "./version.mjs";

export { LEAD_AGENTS, commission, productFile, team };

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
const RECORD = path.join(".pomeranian", "measure-last.json");
const LEAD_RECORD = path.join(".pomeranian", "lead.json");
const PICTURE = /\.(png|jpe?g|webp)$/i;
const USAGE = "usage: node improve.mjs <folder | page.html | url> [--lead | --check | --seal | --done]";
const FLAGS = ["--lead", "--check", "--seal", "--done", "--hook"];
// A measure that has not answered in this long never will: a walk that waits for what does not come.
const PATIENCE = 20 * 60_000;

/** The steps of the run, with the project's own commands written out. */
export const steps = (target, project = target) => {
  const self = `node ${quoted(path.join(HERE, "improve.mjs"))} ${quoted(target)}`;
  const second = `2. A redesign: run ${self} --lead
   It routes the design lead from your decisions and the product as measured, writes
   ${PRODUCT} and the lead's brief, and prints the agent to start: start it. The lead builds
   the look; you check that the journey in the decisions is the one built. A fix: make it
   directly, with edits.`;
  return `
THE RUN, whole, in ${project}: every path below is from that folder. What the page fails is in
${BASELINE}; the guide's sections that apply are in ${CARD}: open them when a step needs them.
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
     Read ${path.join(project, READER)} and do what it says.
5. Apply its corrections in one batch and check. If it said "not yet", ask the same reader
   once whether its blockers are closed; it answers from the changed lines.
6. ${self} --done
   It measures the final page, reads what the session did, and writes the proof and
   ${HANDOVER}. Report from that file.
`.trim();
};

/** The reader's brief: what to read, the four questions, and the form of the answer. */
export const readerBrief = (target = "<folder>", project = target) =>
  `
You are the one reader of an improvement you did not build. Change no file of the product;
your only write is ${VERDICT}. Everything you need is named here: read no guide file.
The product is in ${project}: every path here is from that folder.

Read, in this order: ${DECISIONS} (what was meant); the product's page as it is now;
${CHECKED} (what the measure found on its walk, axe included); the pictures, before in ${BEFORE_DIR} and
now in ${SHOTS}: as loaded at each width, then the two or three states that carry the main
journey, not every picture.

The measure walked the journey in a browser: its record stands for what it covers. Open a
browser yourself only to prove a fault you suspect and it did not walk (a double press, a
key, a state it skipped), in one script.

A walk goes once from empty to done, and the faults of a working product are after that.
Try what this product has of these, in that one script or from its code: change something
already saved and save again (is anything attached to it lost?); type a whole replacement,
then undo (one undo, the whole edit); remove the last item of a list that is shown or
shared (does something unchosen fill the gap?); then compare what is exported or shared
with what was chosen, and check nothing marked private is in it.

If ${CHECKED} says the page was not measured and ${SHOTS} has no picture of it as it is
now, look at it in a browser of your own. If you cannot, you did not see the page: the
verdict is "not yet", its first blocker "the page was not seen", and what you checked from
the code follows as corrections.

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
corrections. When the file is written, seal it: node ${quoted(path.join(HERE, "improve.mjs"))} ${quoted(target)} --seal. A verdict changed after its seal does not count.

Asked again after fixes: answer only whether each earlier blocker is closed, from the changed
lines and the newest ${CHECKED}, rewrite the first line, and seal it again.
`.trim();

/** The file a file:// address names when it is on this machine, else null. */
const fileOf = (target) => {
  try {
    const file = /^file:/i.test(target) ? fileURLToPath(target) : null;
    return file && existsSync(file) ? file : null;
  } catch {
    return null;
  }
};

/** The project folder a target belongs to: its own for a folder, a page or a file's address, this one for a served address. */
export const projectOf = (target) => {
  const file = onDisk(target) ? target : fileOf(target);
  return file ? located(file).root : process.cwd();
};

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};
const mtime = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0);

const digest = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** The run's own folder, dependencies and written notes (DESIGN.md, a README): not the product. */
const aside = (name) => name.startsWith(".") || name === "node_modules" || /\.(md|txt)$/i.test(name);

// Over this many files a product is compared by time of change: hashing it all is not a seal's work.
const HASHED = 5000;

/** Each file of the product with a hash of its content, by its path from `project`; null over HASHED files. */
export function contents(project) {
  const found = {};
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (aside(entry.name)) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      // A link to a file is read as the file; a link to a folder is not followed, since it may lead back here.
      else if (statSync(file, { throwIfNoEntry: false })?.isFile()) {
        found[path.relative(project, file).split(path.sep).join("/")] = digest(file);
        if (Object.keys(found).length > HASHED) throw new RangeError("too many files");
      }
    }
  };
  try {
    walk(project);
  } catch {
    return null;
  }
  return found;
}

/** The files of the product modified after `since`, by path. */
function touchedSince(project, since, dir = project) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (aside(entry.name)) return [];
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return touchedSince(project, since, file);
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return [];
    return mtime(file) > since ? [path.relative(project, file).split(path.sep).join("/")] : [];
  });
}

/**
 * The files of the product that are not as the reader read them: by content when the seal
 * kept it (a file written again with the same text has not changed), else by time of change.
 */
export function changedSince(project, judge) {
  const kept = readJson(path.join(project, SEAL))?.product;
  const now = kept && contents(project);
  if (!now) return touchedSince(project, mtime(judge)).sort();
  return [...new Set([...Object.keys(kept), ...Object.keys(now)])].filter((file) => kept[file] !== now[file]).sort();
}

/** "a.js, b.css and 3 more": the first few of `files`, and how many are left. */
const listed = (files, shown = 3) =>
  `${files.slice(0, shown).join(", ")}${files.length > shown ? ` and ${files.length - shown} more` : ""}`;

/** The reader's verdict file: the one its brief names, else another judge file written in its place; null when none. */
export function judgeOf(project) {
  const dir = path.join(project, ".pomeranian");
  if (!existsSync(dir)) return null;
  const asked = path.basename(VERDICT);
  return existsSync(path.join(dir, asked)) ? asked : (readdirSync(dir).find((name) => /^judge.*\.md$/.test(name)) ?? null);
}

/** The verdict a judge file gives: the words after "Verdict:" on its first such line, marks of emphasis left out; null when it has none. */
export const verdictOf = (text) => String(text).match(/^[#*>\s]*Verdict\**:?\**\s*(.+?)[*\s]*$/im)?.[1] ?? null;
const ships = (verdict) => /^ship\b/i.test(verdict ?? "");

/** The reader's verdict file, sealed: its name and a hash of its text, so a later edit shows, and the product as it was read. */
export function seal(project) {
  const judgeFile = judgeOf(project);
  if (!judgeFile) return null;
  const record = {
    file: judgeFile,
    sha256: digest(path.join(project, ".pomeranian", judgeFile)),
    at: new Date().toISOString(),
    product: contents(project) ?? undefined,
  };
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
    if (aside(entry.name)) continue;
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
export function handover(project, now = new Date(), measuredNow = true, found = undefined, why = "") {
  const [was, final] = [BEFORE_DIR, AFTER_DIR].map((dir) => readJson(path.join(project, dir, "report.json")));
  // A report left by an earlier run says nothing about the page as it is now.
  const is = measuredNow ? final : null;
  const row = (label, key) => `- ${label}: ${was ? counts(was.report)[key] : "not read"} → ${is ? counts(is.report)[key] : "not measured"}`;
  const judgeFile = judgeOf(project);
  const judge = judgeFile ? path.join(project, ".pomeranian", judgeFile) : null;
  const verdict = judge ? (verdictOf(readFileSync(judge, "utf8")) ?? "no verdict line") : null;
  const walked = walkOf(project);
  const sealed = judge ? sealState(project, judgeFile) : null;
  // What the session did with its design lead; undefined when no one asked (a unit's own call).
  const lead = found === undefined ? null : commissionLine(found, scopeOf(project), readJson(path.join(project, LEAD_RECORD)));
  const changed = judge ? changedSince(project, judge) : [];
  const axeUnread = is && gathered(is.report, "warn").some(({ key }) => key === "axe was asked for and not run");
  const open = [
    !is &&
      `the final page could not be measured by this command${why ? ` (${why})` : ""}: the numbers after the arrow are missing, and nothing here says the page passes`,
    !was && "no baseline was taken, so there is no before to compare with",
    !walked && `no walk was written (${WALK}): only the page as loaded was measured`,
    walked && walked !== WALK && `the walk was written as ${walked}, not ${WALK}: it was found and used`,
    !judge && "no independent reader read it",
    changed.length > 0 &&
      `the product changed after the reader's answer (${listed(changed)}): the verdict is on the page before those changes`,
    !existsSync(path.join(project, DECISIONS)) && `no decisions were written (${DECISIONS})`,
    lead?.gap && lead.line,
    axeUnread && "axe could not run on the final page: its accessibility is unverified",
    sealed && sealed !== "sealed" && `the reader's verdict is ${sealed}: it does not count. Ask the reader to confirm it and seal it again`,
    verdict === "no verdict line" &&
      `${path.basename(judge)} has no "Verdict:" line, so it gives no verdict: its first line is "Verdict: ship" or "Verdict: not yet"`,
    verdict &&
      verdict !== "no verdict line" &&
      !ships(verdict) &&
      `the reader's verdict is "${verdict}", not ship: what it names is still open`,
  ].filter(Boolean);
  const ran = told(journal(project));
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
    ...(ran.length ? ["", `The run, from its own record (${JOURNAL}), times in UTC:`, ...ran] : []),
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
    timeout: PATIENCE,
  });
  // A process that could not start, or whose output was cut off, says nothing itself: the reason is kept for it.
  const refused = ran.error
    ? `the measure's own process ${ran.signal || ["ETIMEDOUT", "ENOBUFS"].includes(ran.error.code) ? "was cut short" : "could not be started"} (${ran.error.code ?? firstWords(ran.error.message)})`
    : "";
  return { text: `${ran.stdout ?? ""}${ran.stderr ?? ""}`.trim(), status: ran.error ? null : ran.status, refused };
}

const firstWords = (text) => String(text).split("\n")[0].slice(0, 120);

/**
 * Why a measure of `project` begun at `since` measured nothing, from what it left: the reason
 * its process gave no answer, and the reason the measure itself stopped (its record). "" when
 * it measured, or when its own answer already says so.
 */
export function whyNot(project, since, ran = {}) {
  const record = readJson(path.join(project, RECORD));
  const stopped = record?.stopped && Date.parse(record.at) >= since ? firstWords(record.stopped) : "";
  return [ran.refused, stopped].filter((reason) => reason && !(ran.text ?? "").includes(reason)).join("; ");
}

/** The pictures a check begun at `since` took, in a line; none is said, and so are those an earlier check left. */
export function picturesLine(project, since) {
  const dir = path.join(project, SHOTS);
  const all = existsSync(dir) ? readdirSync(dir).filter((name) => PICTURE.test(name)) : [];
  const taken = all.filter((name) => mtime(path.join(dir, name)) >= since).length;
  if (taken) return `Pictures: ${taken} in ${SHOTS}/`;
  return all.length
    ? `No picture was taken by this check: the ${all.length} in ${SHOTS}/ show an earlier page.`
    : "No picture was taken by this check.";
}

const notMeasured = (project, since, ran) => (whyNot(project, since, ran) ? `: ${whyNot(project, since, ran)}` : "");

/** True when `file` was written at or after `since`: the report of this run, not one left by an earlier one. */
const fresh = (file, since) => mtime(file) >= since;

/** The first call: the baseline, the card, the steps, and the reader's brief on disk. */
function begin(target, named, project) {
  const since = Date.now() - 1000;
  const taken = path.join(project, BEFORE_DIR, "report.json");
  const when = () => new Date(mtime(taken)).toISOString().slice(0, 16).replace("T", " ");
  // A run that has not handed over keeps its baseline: read again mid-work, the page would be compared with itself.
  if (existsSync(taken) && mtime(path.join(project, HANDOVER)) < mtime(taken)) {
    // What the first call writes beside the baseline is written here when it is not there: the steps name each.
    const sheet = path.join(project, BEFORE_DIR, "sheet.md");
    const lacking = (file) => !existsSync(path.join(project, file));
    if (lacking(READER)) writeFileSync(path.join(project, READER), `${readerBrief(named, project)}\n`);
    if (lacking(CARD)) writeFileSync(path.join(project, CARD), `${card(markupOf(target))}\n`);
    if (lacking(BASELINE) && existsSync(sheet)) writeFileSync(path.join(project, BASELINE), readFileSync(sheet, "utf8"));
    console.log(
      `The baseline of ${when()} UTC stands (${BASELINE}): this run has not handed over, so the page was not read again. To start over, delete ${BEFORE_DIR}.\n\n${steps(named, project)}`,
    );
    return 0;
  }
  const before = measured(named, ["--before", "--axe"]);
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  writeFileSync(path.join(project, READER), `${readerBrief(named, project)}\n`);
  const read = fresh(taken, since);
  const none = existsSync(taken)
    ? `the baseline of ${when()} UTC, from an earlier run, stands`
    : "there is no baseline, and the hand-over will say so";
  const head = read
    ? before.text
    : `The product could not be read in a browser (measure exit ${before.status ?? "none"}${notMeasured(project, since, { ...before, text: "" })}); ${none}.\n${before.text}`;
  // The findings and the rules go to files: a long answer is read in part, and the steps are what must be read.
  writeFileSync(path.join(project, BASELINE), `${head}\n`);
  writeFileSync(path.join(project, CARD), `${card(markupOf(target))}\n`);
  const failing = read ? counts(readJson(path.join(project, BEFORE_DIR, "report.json")).report).fail : null;
  const summary = read ? `The page as it is: ${failing} failing check${failing === 1 ? "" : "s"} (${BASELINE}).` : head.split("\n")[0];
  noted(project, "baseline", read ? { read, failing } : { read, why: whyNot(project, since, { ...before, text: "" }) });
  console.log([summary, "", steps(named, project)].join("\n"));
  return read ? 0 : 1;
}

/** --lead, once the decisions are written: the one routing of the lead, its brief written, the agent to start printed. */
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
  // An existing product, said to the router as a fact: its baseline, or an empty one when it was not read.
  const before = beforeOf(project) ?? { counts: { fail: 0, warn: 0, borrowed: 0, slots: 0 }, findings: [] };
  const routing = route(decisions, undefined, "", before);
  noted(project, "routed", {
    brief: path.basename(file),
    surface: routing.surface,
    tools: routing.tools.filter((t) => t.installed).map((t) => t.tool),
    absent: [...routing.tools.filter((t) => !t.installed).map((t) => t.tool), ...routing.notInstalled.map((t) => t.tool)],
  });
  console.log(handOver(routing, project, file, decisions, false));
  return 0;
}

/** A check during the work: the walk when there is one, pictures kept, the answer kept for the reader. */
function check(named, project) {
  const since = Date.now() - 1000;
  const walk = walkOf(project) ? ["--steps", walkOf(project)] : [];
  // The pictures of an earlier check show an earlier page: only this check's are kept.
  const shots = path.join(project, SHOTS);
  if (existsSync(shots)) for (const name of readdirSync(shots)) if (/\.png$/i.test(name)) rmSync(path.join(shots, name), { force: true });
  const ran = measured(named, [...walk, "--axe", "--shots", SHOTS]);
  // A page that did not answer was not measured either: the one finding is that it did not load.
  const unloaded = /^FAIL page did not load\b/m.test(ran.text);
  const why = whyNot(project, since, ran) || (unloaded ? "the page did not load" : "");
  const unmeasured = ran.status === null || ran.status > 1 || unloaded;
  const text = [
    ran.text,
    unmeasured && `The page was NOT measured${why ? `: ${why}` : ""}. Nothing here says it passes.`,
    !unmeasured && !walk.length && `No walk yet (${WALK}): only the page as loaded was measured.`,
    picturesLine(project, since),
  ]
    .filter(Boolean)
    .join("\n");
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  writeFileSync(path.join(project, CHECKED), `${text}\n`);
  noted(project, "check", unmeasured ? { measured: false, why } : { measured: true, clean: ran.status === 0 });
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
  noted(project, "done", { measured: measuredNow, clean: measuredNow && !counts(readJson(report).report).fail });
  const calls = sessionCalls(transcript);
  const found = calls ? commissionOf(calls) : null;
  const text = handover(
    project,
    new Date(),
    measuredNow,
    found,
    measuredNow ? "" : whyNot(project, since, { ...ran, text: "" }) || (/page did not load/.test(ran.text) ? "the page did not load" : ""),
  );
  writeFileSync(path.join(project, HANDOVER), `${text}\n`);
  log(`${ran.text}\n\n${text}`);
  // Done means measured clean and a sealed "ship" from the reader on the page as it is now.
  const judgeFile = judgeOf(project);
  const judge = judgeFile && path.join(project, ".pomeranian", judgeFile);
  const shipped =
    judge &&
    ships(verdictOf(readFileSync(judge, "utf8"))) &&
    sealState(project, judgeFile) === "sealed" &&
    changedSince(project, judge).length === 0;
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
    for (const [, double, single, bare] of command.matchAll(
      /\bnode\s+(?:"[^"]*improve\.mjs"|'[^']*improve\.mjs'|[^\s"';&|]*improve\.mjs)\s+(?:"([^"]+)"|'([^']+)'|([^\s"';&|<]+))/g,
    )) {
      const found = double ?? single ?? bare;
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
  const typed = fileOf(target) ?? target;
  const named = onDisk(typed) ? path.resolve(input.cwd ?? ".", typed) : typed;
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
  const places = argv.filter((arg) => !arg.startsWith("--"));
  const unknown = argv.filter((arg) => arg.startsWith("--") && !FLAGS.includes(arg));
  // A mistyped flag is not a first call: that would read the page again as its own baseline.
  if (places.length !== 1 || unknown.length) {
    console.error(
      [
        unknown.length && `improve: no such flag: ${unknown.join(", ")}`,
        places.length > 1 && `improve: one product at a time (a path with a space goes in quotes): ${places.join(" | ")}`,
        USAGE,
      ]
        .filter(Boolean)
        .join("\n"),
    );
    return 2;
  }
  // The address of a file on this machine is that file: served like any page, so its styles and scripts load.
  const target = addressOf(places[0]);
  if (!onDisk(target) && !/^https?:\/\//i.test(target)) {
    console.error(`improve: ${target} is not a folder or a page on this machine, nor an address that starts with http.\n${USAGE}`);
    return 2;
  }
  // An address stays as typed; a folder is named whole, so each later command finds it from anywhere.
  const named = onDisk(target) ? path.resolve(target) : target;
  const project = projectOf(target);
  if (!startCheck(project)) return 2;
  if (argv.includes("--seal")) {
    const record = seal(project);
    if (record) noted(project, "seal", { file: record.file });
    console.log(record ? `Sealed ${record.file} (${record.sha256.slice(0, 12)}).` : "No judge file in .pomeranian to seal.");
    return record ? 0 : 1;
  }
  if (argv.includes("--done")) return close(named, project);
  if (argv.includes("--lead")) return lead(named, project);
  if (argv.includes("--check")) return check(named, project);
  return begin(target, named, project);
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
