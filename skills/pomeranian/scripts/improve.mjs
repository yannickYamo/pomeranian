#!/usr/bin/env node
// pomeranian: improve a product that already exists, in a handful of steps.
//
//   node improve.mjs <folder | page.html | url>           read it: the findings, the rules that apply, the steps
//   node improve.mjs <folder | page.html | url> --check   measure the change so far: what still fails, and pictures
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
const DIRECTION = path.join(".pomeranian", "direction.md");
const SEAL = path.join(".pomeranian", "seal.json");
const USAGE = "usage: node improve.mjs <folder | page.html | url> [--check | --seal | --done]";

/** The steps of the run, with the project's own commands written out. */
export const steps = (target) => {
  const self = `node ${path.join(HERE, "improve.mjs")} ${target}`;
  return `
THE RUN, whole. Read nothing more from the guide unless a line above leaves a question.
1. Decide, in ${DECISIONS}, in a dozen lines: who it is for, where they are and the moment;
   what hurts; each step they take today and whether it goes, is answered from what the
   product already has, is done for them with an undo, or is proposed with its reason; what
   works and is kept (keys, names, saved choices, a brand the product ships on purpose: a
   design system, a logo, its tokens; a scaffold's defaults are not a brand). A default
   people have learned (the order of a list, what opens first, what a key does) is not
   changed for them: the better one is offered a press away, and said.
2. The direction, from a design tool, before any edit. Load impeccable (shape) for a screen
   people work in, design-taste-frontend for a public page, and brief it from ${DECISIONS}:
   the customer, their place and moment, the job, what must stay. Name no style (no colour,
   face, "quiet" or "sleek"): the tool decides the type, the colour, the composition and the
   one idea that makes this product itself, from the customer's world. Write what it
   decided in ${DIRECTION}, its first line "Direction by: <tool>". The look is its call;
   legibility, contrast and the journey stay yours.
3. Build the direction and the journey in place, with edits: the stylesheet first, then the
   markup, then the lines of script the journey needs. Do not write a file that exists out
   again whole unless the direction changes most of it; then say so in the decisions.
4. Write the walk of the main journey as ${WALK}, then:
     ${self} --check
   The walk presses the main action twice in a row once, and checks it acted once. The check
   measures what the change needs and saves pictures in ${SHOTS}. Look at two or three,
   fix everything it names and everything you see in one batch, and check again. Three
   checks carry most runs; no other measure command is needed.
5. One reader who did not build it, and who changes no file. Start one agent
   (pomeranian-judge where there is one) with this prompt and nothing more:
     Read ${path.join(target, READER)} and do what it says.
6. Apply its corrections in one batch and check. If it said "not yet", ask the same reader
   once whether its blockers are closed; it answers from the changed lines.
7. ${self} --done
   It measures the final page, and writes the proof and ${HANDOVER}. Report from that file.
`.trim();
};

/** The reader's brief: what to read, the four questions, and the form of the answer. */
export const readerBrief = (target = "<folder>") =>
  `
You are the one reader of an improvement you did not build. Change no file of the product;
your only write is ${VERDICT}. Everything you need is named here: read no guide file.

Read, in this order: ${DECISIONS} (what was meant); the product's page as it is now;
${CHECKED} (what the measure found on its walk); the pictures, before in ${BEFORE_DIR} and
now in ${SHOTS}: as loaded at each width, then the two or three states that carry the main
journey, not every picture.

The measure walked the journey in a browser: its record stands for what it covers. Open a
browser yourself only to prove a fault you suspect and it did not walk (a double press, a
key, a state it skipped), in one script.

Answer four questions, each from what you saw:
1. Is the customer's problem really easier? Count the presses of the main task before and now.
2. Was anything useful lost: a key, an order, a default, a name, a saved choice, a fact on screen?
3. Does the look reach the bar? Load the impeccable skill once, with critique, on the two
   as-loaded pictures. Then answer plainly: could this screen belong to any product of its
   kind? Does its look come from the customer's world and from ${DIRECTION}? Is the main
   working element designed, or only listed? On a request to make the experience better, a
   look that could belong to any product is a blocker.
4. Which corrections are worth most? Three at most, each with where it is and what to do.

Write ${VERDICT} in under 300 words. Its first line is "Verdict: ship" or "Verdict: not yet";
"not yet" is for a blocker only (the main task fails, something useful was lost, a fault a
customer would meet, a look that could belong to any product). Then the blockers, then the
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

/** The first line of the direction file ("Direction by: <tool>"), or null when none was written. */
export function directionBy(project) {
  const file = path.join(project, DIRECTION);
  if (!existsSync(file)) return null;
  return (
    readFileSync(file, "utf8")
      .match(/^Direction by:\s*(.+)$/im)?.[1]
      .trim() ?? "a direction without its tool named"
  );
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

/**
 * The hand-over as text, from what the run left in `project`: the two measures, the reader's
 * answer and the decisions. What was not done is said, never left out.
 */
export function handover(project, now = new Date(), measuredNow = true) {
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
  const walked = existsSync(path.join(project, WALK));
  const sealed = judge ? sealState(project, judgeFile) : null;
  const direction = directionBy(project);
  const directionLate =
    direction &&
    was &&
    mtime(path.join(project, DIRECTION)) > mtime(path.join(project, BEFORE_DIR, "report.json")) &&
    mtime(path.join(project, DIRECTION)) >= lastChange(project);
  const open = [
    !is &&
      "the final page could not be measured by this command: the numbers after the arrow are missing, and nothing here says the page passes",
    !was && "no baseline was taken, so there is no before to compare with",
    !walked && `no walk was written (${WALK}): only the page as loaded was measured`,
    !judge && "no independent reader read it",
    judge &&
      lastChange(project) > mtime(judge) &&
      "the product changed after the reader's answer: the verdict is on the page before those changes",
    !existsSync(path.join(project, DECISIONS)) && `no decisions were written (${DECISIONS})`,
    !direction && `no design tool set the direction (${DIRECTION}): the look is the builder's own`,
    directionLate && `the direction was written after the last change to the product: it did not shape the build`,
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
    `The direction: ${direction ? `by ${direction} (${DIRECTION})` : "none from a design tool"}`,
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
  const before = measured(named, ["--before"]);
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  writeFileSync(path.join(project, READER), `${readerBrief(named)}\n`);
  const read = fresh(path.join(project, BEFORE_DIR, "report.json"), since);
  const head = read
    ? before.text
    : `The product could not be read in a browser (measure exit ${before.status ?? "none"}); there is no baseline, and the hand-over will say so.\n${before.text}`;
  // The steps first: a long baseline and card can push them past what an agent reads.
  console.log(
    [steps(named), "", head, "", "THE RULES THAT APPLY (the guide's own sections):", card(markupOf(target)), "", steps(named)].join("\n"),
  );
  return read ? 0 : 1;
}

/** A check during the work: the walk when there is one, pictures kept, the answer kept for the reader. */
function check(named, project) {
  const walk = existsSync(path.join(project, WALK)) ? ["--steps", WALK] : [];
  const ran = measured(named, [...walk, "--shots", SHOTS]);
  const note = walk.length ? "" : `\nNo walk yet (${WALK}): only the page as loaded was measured.`;
  const text = `${ran.text}${note}\nPictures: ${SHOTS}/`;
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  writeFileSync(path.join(project, CHECKED), `${text}\n`);
  console.log(text);
  return ran.status === 0 ? 0 : 1;
}

/** The closing call: the final measure, the proof and the hand-over. Returns 1 when the page fails or was not measured. */
export function close(named, project, log = console.log) {
  const since = Date.now() - 1000;
  const walk = existsSync(path.join(project, WALK)) ? ["--steps", WALK] : [];
  const ran = measured(named, ["--after", ...walk]);
  const report = path.join(project, AFTER_DIR, "report.json");
  // Measured means this run wrote the report and the page answered: a page that did not load
  // fails one check and warns of nothing, which would read as an improvement.
  const loaded = (file) => !gathered(readJson(file)?.report ?? {}, "fail").some(({ key }) => key === "page did not load");
  const measuredNow = ran.status !== null && ran.status < 2 && fresh(report, since) && loaded(report);
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  const text = handover(project, new Date(), measuredNow);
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
  return measuredNow && !counts(readJson(report).report).fail && shipped ? 0 : 1;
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
  close(named, project, (line) => (text = line));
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
  if (argv.includes("--check")) return check(named, project);
  return begin(target, named, project);
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
