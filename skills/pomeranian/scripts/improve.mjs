#!/usr/bin/env node
// pomeranian: improve a product that already exists, in a handful of steps.
//
//   node improve.mjs <folder | page.html | url>           read it: the findings, the rules that apply, the steps
//   node improve.mjs <folder | page.html | url> --done    measure the result, write the proof and the hand-over
//
// The work a run does not need a model for is done here. The first call serves the project,
// reads it in a browser (measure.mjs --before) and prints everything the run needs in one
// answer: what fails, the few sections of the guide that apply (card.mjs), and the steps to a
// hand-over. The second measures the finished page itself, so a hand-over never rests on a
// measure taken before the last change, and writes it from the files, so a run that ran out
// of room still ends with a true record.
//
// Exit: 0; 1 when the finished page still fails a check; 2 on a usage error.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { card, markupOf } from "./card.mjs";
import { counts } from "./measure/before.mjs";
import { isMain } from "./measure/main.mjs";
import { AFTER_DIR, BEFORE_DIR } from "./measure/options.mjs";
import { located, onDisk } from "./measure/serve.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WALK = path.join(".pomeranian", "walk.mjs");
const DECISIONS = path.join(".pomeranian", "decisions.md");
const HANDOVER = path.join(".pomeranian", "handover.md");
const USAGE = "usage: node improve.mjs <folder | page.html | url> [--done]";

/** The steps of the run, with the project's own commands written out. */
export const steps = (target) =>
  `
THE RUN, whole. Read nothing more from the guide unless a line above leaves a question.
1. Decide, in ${DECISIONS}, in a dozen lines: who it is for and the moment; what hurts; each
   step they take today and whether it goes, is answered from what the product already has, is
   done for them with an undo, or is proposed with its reason; what works and is kept (keys,
   order, names, saved choices); the look (a screen worked in all day is sleek; the faces and
   colours it ships are kept).
2. Change the product in place, in one batch of edits. Working code stays: restyle through
   the stylesheet, change logic only where the journey changes. A whole rewrite is a choice,
   written in the decisions with its reason.
3. Write the walk of the main journey as ${WALK}, then measure:
     node ${path.join(HERE, "measure.mjs")} ${target} --steps ${WALK}
   Fix everything it names in one batch, then measure once more. Look at two or three of
   its pictures yourself (.pomeranian/shots).
4. One reader who did not build it, and who changes no file: start one agent
   (pomeranian-judge where there is one) with ${DECISIONS}, this folder and the pictures in
   ${BEFORE_DIR} and .pomeranian/shots. It answers four questions: is the customer's problem
   really easier; was anything useful lost; does the look reach its bar (it loads the
   impeccable skill with critique for that, once); which three corrections are worth most.
   It saves its answer as .pomeranian/judge-walk.md, starting "Verdict: ship" or "Verdict: not yet".
5. Apply its corrections in one batch.
6. node ${path.join(HERE, "improve.mjs")} ${target} --done
   It measures the final page, and writes the proof and ${HANDOVER}. Report from that file.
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

/** The newest change to a file of the product itself, the run's own folder left out. */
function lastChange(project) {
  let newest = 0;
  for (const entry of readdirSync(project, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const file = path.join(project, entry.name);
    newest = Math.max(newest, entry.isDirectory() ? lastChange(file) : mtime(file));
  }
  return newest;
}

/**
 * The hand-over as text, from what the run left in `project`: the two measures, the reader's
 * answer and the decisions. What was not done is said, never left out.
 */
export function handover(project, now = new Date()) {
  const [was, is] = [BEFORE_DIR, AFTER_DIR].map((dir) => readJson(path.join(project, dir, "report.json")));
  const row = (label, key) => `- ${label}: ${was ? counts(was.report)[key] : "not read"} → ${is ? counts(is.report)[key] : "not read"}`;
  const judgeFile = readdirSync(path.join(project, ".pomeranian")).find((name) => /^judge.*\.md$/.test(name));
  const judge = judgeFile ? path.join(project, ".pomeranian", judgeFile) : null;
  const verdict = judge
    ? (readFileSync(judge, "utf8")
        .match(/^Verdict:\s*(.+)$/im)?.[1]
        .trim() ?? "no verdict line")
    : null;
  const walked = existsSync(path.join(project, WALK));
  const open = [
    !was && "no baseline was taken, so there is no before to compare with",
    !walked && `no walk was written (${WALK}): only the page as loaded was measured`,
    !judge && "no independent reader read it",
    judge &&
      lastChange(project) > mtime(judge) &&
      "the product changed after the reader's answer: the verdict is on the page before those changes",
    !existsSync(path.join(project, DECISIONS)) && `no decisions were written (${DECISIONS})`,
  ].filter(Boolean);
  return [
    `# Hand-over, ${now.toISOString().slice(0, 16).replace("T", " ")} UTC`,
    "",
    "Measured on the final page, by this command:",
    row("failing checks", "fail"),
    row("warnings", "warn"),
    row("borrowed parts", "borrowed"),
    "",
    `The reader: ${verdict ? `${verdict} (${path.relative(project, judge)})` : "none"}`,
    `The decisions: ${existsSync(path.join(project, DECISIONS)) ? DECISIONS : "none written"}`,
    `The proof, to open or share: ${path.join(AFTER_DIR, "proof.html")}`,
    "",
    open.length ? `Not done or not verified:\n${open.map((line) => `- ${line}`).join("\n")}` : "Nothing was left unverified.",
  ].join("\n");
}

/** Runs the measure on `target` with `flags`, from the project, and returns what it printed. */
function measured(target, flags) {
  const ran = spawnSync(process.execPath, [path.join(HERE, "measure.mjs"), target, ...flags], {
    encoding: "utf8",
    cwd: projectOf(target),
    maxBuffer: 1 << 26,
  });
  return `${ran.stdout ?? ""}${ran.stderr ?? ""}`.trim();
}

function main(argv) {
  const target = argv.find((arg) => !arg.startsWith("--"));
  if (!target) {
    console.error(USAGE);
    return 2;
  }
  // An address stays as typed; a folder is named whole, so each later command finds it from anywhere.
  const named = onDisk(target) ? path.resolve(target) : target;
  const project = projectOf(target);
  if (!argv.includes("--done")) {
    console.log(
      [
        measured(named, ["--before"]),
        "",
        "THE RULES THAT APPLY (the guide's own sections):",
        card(markupOf(target)),
        "",
        steps(named),
      ].join("\n"),
    );
    return 0;
  }
  const walk = existsSync(path.join(project, WALK)) ? ["--steps", WALK] : [];
  console.log(measured(named, ["--after", ...walk]));
  mkdirSync(path.join(project, ".pomeranian"), { recursive: true });
  const text = handover(project);
  writeFileSync(path.join(project, HANDOVER), `${text}\n`);
  console.log(`\n${text}`);
  const after = readJson(path.join(project, AFTER_DIR, "report.json"));
  return after && counts(after.report).fail ? 1 : 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
