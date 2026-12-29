#!/usr/bin/env node
// pomeranian: which design tools this brief calls, the part each serves and why.
//
//   node route.mjs <BRIEF.md> [--ask "<the user's words>"] [--json]
//   node route.mjs --effects [picture|surface|motion|type|pointer|layout|film]
//   node route.mjs --table      every registry tool: stage, role, when, action, principles, takes and gives, tree
//   node route.mjs --find "<what someone wants>" [--for <BRIEF.md>] [--json]   the exact pieces inside the tools and the guide that answer it
//
// Reads the filled brief's Register, Job, World, Delight moment and Needs lines (labels with or
// without bold), and prints every tool the context routes (references/tools.md),
// each with its part and the reason. A tool is installed when <dir>/<name>/SKILL.md exists in
// $POMERANIAN_TOOLS_DIR (folders joined by the path delimiter), else in any agent's skills
// folder (.agents, .claude, .codex, .cursor, .gemini, .grok) in the home or the project, or a
// skills folder under ~/.claude/plugins; one that is not is listed as
// "not installed", never an error. Each installed tool it lists as Required runs on its
// unattended path and is recorded in the result's `tools` ledger, which result-check.mjs
// --brief holds to that list; one listed As needed is loaded when the work calls for it. Without a filled Needs line the needs are guessed from the brief's words, said
// in the output and as "guessed": true in --json. An effect the user's words (--ask) or the
// brief's Direction, Delight moment, World, Visuals or Tools lines name (assets/effects.json:
// glassmorphism, an exploded view, a scroll story...) routes its tool with its practice.
// --find names the piece, not only the tool: a section of an installed skill, an entry of its
// library, a React Bits component, an effect of the catalogue, with where it is, how to use it
// and the tool's own "not" (measure/pieces.mjs); the agent reads the one that fits and builds from it.
// --tool prints a registry tool's card (or every card of a part): when, not, practice, install,
// the tools always used with it, its tree, and what shows it was used. With a brief it also prints each
// row's sections, the UX principles the context calls (and any no routed tool serves), and the
// graph's steps per stage; --json adds the edges, what each tool takes and gives. --effects lists the catalogue, by kind, to recommend from when nobody named one. `read` names
// the references this context sends the run to. In Claude Code the plugin's stop hook
// (scripts/run-gate.mjs, wired in hooks/hooks.json) holds an agent that routed a brief here until result-check.mjs
// --brief passes on its result.
// Exit 0, or 2 when the brief cannot be read.

import { existsSync, readFileSync, statSync } from "node:fs";
import { required } from "./measure/result-rules.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { houseOf } from "./house.mjs";
import { quoted } from "./measure/main.mjs";
import { startCheck } from "./version.mjs";
import { BRIEFS, contextOf, EFFECTS, PRINCIPLES, readBrief, REGISTRY, registryTool, route, STAGES, toolCard } from "./measure/routing.mjs";
import { budgetNote, startNotes, toolNotes } from "./measure/start.mjs";
import { asked, find, fits, pieces } from "./measure/pieces.mjs";
import { CHECKS } from "./measure/effect-reading.mjs";
import { noted } from "./measure/journal.mjs";
import { beforeOf, briefProject, handOver } from "./measure/lead.mjs";

const USAGE =
  'usage: route.mjs <BRIEF.md> [--ask "<words>"] [--json] | route.mjs --find "<words>" [--for <BRIEF.md> | --for none] [--json] | route.mjs --effects [kind] | route.mjs --tool <id|part> | route.mjs --table';

/** The registry as one markdown table, by stage: what each tool is called for, does and carries out. */
function table() {
  const cell = (x) => String(x).replace(/\|/g, "/");
  const branch = (t) => [...(t.commands ?? []), ...(t.sections ?? [])].map((x) => x.name).join(", ");
  const parents = (t) => REGISTRY.filter((p) => p.with?.includes(t.id) || p.sections?.some((x) => x.tool === t.id)).map((p) => p.id);
  const name = (id) => PRINCIPLES.find((p) => p.id === id)?.name.split(":")[0] ?? id;
  console.log("| Stage | Role | Tool | Called when | Action | Serves | Takes → gives | Tree |\n|---|---|---|---|---|---|---|---|");
  for (const t of [...REGISTRY].sort((a, b) => STAGES.indexOf(a.stage) - STAGES.indexOf(b.stage)))
    console.log(
      `| ${[t.stage, t.role, t.id, t.when.join(", ") || `through ${parents(t).join(", ")}`, t.practice.split(/(?<=\.)\s/)[0], t.serves.map(name).join("; "), `${t.takes.join(", ")} → ${t.gives.join(", ")}`, branch(t)].map(cell).join(" | ")} |`,
    );
}

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** One answer of --find, in a line or three. */
const pieceLine = (hit) =>
  `${hit.tool}: ${hit.title}\n    has: ${hit.met.join(", ")}\n    use: ${hit.use}${hit.summary ? `\n    is: ${hit.summary}` : ""}${hit.not ? `\n    not: ${hit.not}` : ""}`;

/** True for a brief nothing can be read from: an empty file, or the template with none of its first lines filled. */
function saysNothing(text) {
  const fields = readBrief(text);
  const blank = ["asked", "who and the moment before", "register", "needs"].every((key) => !String(fields[key] ?? "").trim());
  return !text.trim() || (Object.keys(fields).length >= 10 && blank);
}

// Where a run keeps what it is building for: the brief of a build, the decisions of an improvement.
const HELD = [...BRIEFS, path.join(".pomeranian", "decisions.md")];

/**
 * --find: the pieces for the words asked. With the run's brief (--for <file>, else the one in
 * this folder), a piece of a tool the registry does not route for that brief is left out and
 * named, so a work screen is not offered a showcase effect. The words no answer has are said:
 * a search by words cannot tell an answer from a namesake, and the reader should know.
 */
// More words than this in one search is more than one idea.
const SEVERAL = 5;

function found(args) {
  const at = args.indexOf("--for");
  const given = at >= 0 ? args[at + 1] : HELD.find((name) => existsSync(name));
  const want = args.filter((arg, i) => arg !== "--json" && (at < 0 || (i !== at && i !== at + 1))).join(" ");
  if (!want) {
    console.error(USAGE);
    return 2;
  }
  // "--for none" searches everything: the brief in the folder narrows only until the person says otherwise.
  if (at >= 0 && given !== "none" && (!given || !existsSync(given))) {
    console.error(`route: no brief at ${given ?? "--for"}; searching without one`);
  }
  // A brief that says nothing yet narrows nothing: read as a brief, it would pass for a work screen.
  const brief = given && existsSync(given) ? readFileSync(given, "utf8") : "";
  const context = brief && !saysNothing(brief) ? contextOf(brief) : null;
  const all = pieces();
  const hits = find(want, all, 5, context);
  const out = context
    ? [
        ...new Set(
          find(want, all, 5)
            .filter((hit) => !fits(hit.tool, context))
            .map((hit) => hit.tool),
        ),
      ]
    : [];
  if (args.includes("--json")) {
    console.log(JSON.stringify(hits, null, 2));
    return 0;
  }
  const unmet = asked(want).filter((word) => !hits.some((hit) => hit.met.includes(word)));
  const notes = [
    out.length && `Left out, not routed for this brief (${given}): ${out.join(", ")}. To search them too: --for none.`,
    // One idea a search: several at once are answered by whichever word is rarest.
    asked(want).length > SEVERAL &&
      `This asks for several things at once (${asked(want).length} words). Ask for each alone: one idea a search finds more.`,
    hits.length && unmet.length && `No answer above has: ${unmet.join(", ")}. If that is the point, ask for it alone.`,
  ].filter(Boolean);
  console.log(
    hits.length
      ? [...hits.map(pieceLine), ...notes].join("\n")
      : `route: nothing in the tools or the guide answers "${want}"; say it in other words`,
  );
  return 0;
}

/** The catalogue commands (--find, --tool, --table, --effects): their exit status, or null for a brief. */
function catalogue(argv) {
  if (argv[0] === "--find") return found(argv.slice(1));
  if (argv[0] === "--tool") {
    // A name a tool had before (a skill since merged into another) finds the tool it became.
    const known = argv[1] && (registryTool(argv[1])?.id ?? argv[1]);
    const cards = REGISTRY.filter((t) => !known || t.id === known || t.part === known);
    if (!cards.length) {
      console.error(`route: no tool or part ${argv[1]} in assets/tools.json`);
      return 2;
    }
    console.log(cards.map(toolCard).join("\n"));
    return 0;
  }
  if (argv[0] === "--table") {
    table();
    return 0;
  }
  if (argv[0] === "--effects") {
    const kind = argv[1];
    const kinds = [...new Set(EFFECTS.map((x) => x.kind))];
    if (kind && !kinds.includes(kind)) {
      console.error(`route: no effects of kind ${kind}; the kinds are ${kinds.join(", ")}`);
      return 2;
    }
    for (const e of EFFECTS.filter((x) => !kind || x.kind === kind))
      console.log(`${e.kind.padEnd(8)} ${e.name.padEnd(19)} ${e.tool}${e.also ? ` (or ${e.also})` : ""}: ${e.practice}. Not: ${e.not}`);
    return 0;
  }
  return null;
}

function main(argv) {
  const listed = catalogue(argv);
  if (listed !== null) return listed;
  const json = argv.includes("--json");
  const at = argv.indexOf("--ask");
  const ask = at >= 0 ? (argv[at + 1] ?? "") : "";
  const rest = argv.filter((arg, i) => arg !== "--json" && (at < 0 || (i !== at && i !== at + 1)));
  if (rest.length !== 1 || rest[0].startsWith("-")) {
    console.error(USAGE);
    return 2;
  }
  let text;
  try {
    text = readFileSync(rest[0], "utf8");
  } catch (error) {
    console.error(`route: ${rest[0]} cannot be read (${error.message})`);
    return 2;
  }
  // Nothing is routed, and no lead is briefed, from a brief that says nothing yet.
  if (saysNothing(text)) {
    console.error(
      `route: ${rest[0]} is ${text.trim() ? "still the template, no line filled" : "empty"}: nothing can be routed from it. Fill what is known (Asked, who it is for, Register, Needs), then route it.`,
    );
    return 2;
  }
  // The version first, and a mixed or replaced install stops here, before anything is built on it.
  if (!json && !startCheck(projectOf(rest[0]))) return 2;
  const routing = route(text, undefined, ask, baselineOf(projectOf(rest[0])));
  if (json) {
    // What the brief names that the router cannot act on is part of the plan, as in the text.
    console.log(JSON.stringify({ ...routing, notes: toolNotes(readBrief(text)).map((note) => note.trim()) }, null, 2));
    return 0;
  }
  const missing = routing.tools.filter((t) => !t.installed).length + routing.notInstalled.length;
  console.log(
    `route: ${routing.showcase ? "showcase " : ""}${routing.surface}, job ${routing.job}; ${routing.tools.length} tools routed, ${missing} not installed`,
  );
  // Before anything is spent: the house to build on, what the brief withholds, the checkpoint.
  for (const note of startNotes(readBrief(text), houseOf(projectOf(rest[0])))) console.log(note);
  if (routing.baseline) console.log(routing.baseline);
  console.log(budgetNote(BUDGETS, ...soFar(rest[0])));
  printTools(routing);
  printNotInstalled(routing.notInstalled);
  // The routing as it was decided, kept with the run: which tools, and which it asked for that are not here.
  noted(projectOf(rest[0]), "routed", {
    brief: path.basename(rest[0]),
    surface: routing.surface,
    tools: routing.tools.filter((t) => t.installed).map((t) => t.tool),
    absent: [...routing.tools.filter((t) => !t.installed).map((t) => t.tool), ...routing.notInstalled.map((t) => t.tool)],
  });
  console.log(handOver(routing, projectOf(rest[0]), rest[0], text, !routing.baseline));
  for (const c of routing.clashes) console.log(`  Clash: ${c.a} and ${c.b}: ${c.why}`);
  const unserved = routing.principles.filter((p) => !p.servedBy.length).map((p) => p.id);
  console.log(
    `  principles: ${routing.principles.map((p) => p.id).join(", ")}${unserved.length ? ` (no tool serves: ${unserved.join(", ")})` : ""}`,
  );
  // The stages and their steps stay in --json: printed, a tool's commands by stage would read as calls to make one by one.
  // Read as each part comes up, a reference is not carried through every turn before it is needed.
  const later = new Set(routing.readLater.map((r) => r.file));
  console.log(
    `  read now: ${routing.read
      .filter((r) => !later.has(r))
      .map((r) => `references/${r}`)
      .join(", ")}`,
  );
  console.log(`  read when you reach it: ${routing.readLater.map((r) => `${r.file} (${r.when})`).join("; ")}`);
  if (routing.asked.length) console.log(`  (asked for: ${routing.asked.join(", ")})`);
  if (routing.briefed.length) console.log(`  (the brief names: ${routing.briefed.join(", ")})`);
  // What the person or the brief named, pointed at the piece that makes it.
  for (const name of [...new Set([...routing.asked, ...routing.briefed])])
    for (const hit of find(name).slice(0, 2)) console.log(`  piece for ${name}: ${hit.tool}: ${hit.title}; ${hit.use}`);
  if (routing.surface === "unknown") console.log("  (the brief's Register is not filled: read as an app screen)");
  if (routing.guessed) console.log("  (needs guessed from the brief's words; fill the Needs line)");
  for (const line of doneWhen(routing, rest[0])) console.log(line);
  return 0;
}

// One sentence of a tool's reason: the rest is on its card.
const brief = (why) => {
  const first = why.split(/(?<=[.;|])\s/)[0];
  return first.length > 150 ? `${first.slice(0, 149)}…` : first;
};

// Why a required tool is here. What the brief asked for is kept whole; a part chosen from
// the registry names its options by id, since each one's card says the rest.
const said = (t) => {
  const [own] = t.why.split(" | one of:");
  const why = t.part === "asked" || /^(asked for|the brief names)/.test(own) ? own : brief(own);
  return t.options ? `${why} | one of: ${t.options.join(", ")}, or the floor with why` : why;
};

/**
 * The tools of a routing, in two lists. Those that make and judge the look are printed with
 * why; the others by name under their part, since one is loaded only when the work calls
 * for it and its card (route.mjs --tool <id>) says the rest. A short answer is read on
 * every turn after it, so its length is a cost.
 */
function printTools(routing) {
  const needed = routing.tools.filter(required);
  const optional = routing.tools.filter((t) => !needed.includes(t));
  const width = Math.max(...needed.map((t) => t.tool.length), 4);
  const partWidth = Math.max(...needed.map((t) => t.part.length), 4);
  console.log(
    `Required (${needed.length}): the lead runs the direction tool whole; the others shape or judge the build. "Lean" or "fast" drops none: a skip needs the Means or Reference line.`,
  );
  for (const t of needed)
    console.log(`  ${t.part.padEnd(partWidth)}  ${t.tool.padEnd(width)}  ${t.installed ? "" : "not installed: "}${said(t)}`);
  for (const t of needed.filter((x) => x.sections || x.with))
    console.log(
      `  ${t.tool}: ${[t.sections && `sections ${t.sections.join(", ")}`, t.with && `with ${t.with.join(", ")}`, t.moments && `for ${t.moments.join(", ")}`].filter(Boolean).join("; ")}`,
    );
  if (!optional.length) return;
  console.log(
    `As needed (${optional.length}): load one when the work calls for it (its card: route.mjs --tool <id>); none recorded if left out.`,
  );
  const byPart = new Map();
  for (const t of optional)
    byPart.set(t.part, [
      ...(byPart.get(t.part) ?? []),
      ...(t.options ?? [t.tool]).map((id) => (t.installed ? id : `${id} (not installed)`)),
    ]);
  for (const [part, names] of byPart) console.log(`  ${part}: ${names.join(", ")}`);
}

/**
 * The skills this brief calls that are not installed, each with its install line: installed
 * (when the Means allows), each is used where its part comes up; left out, the hand-over
 * names it among what was capped.
 */
function printNotInstalled(list) {
  if (!list.length) return;
  console.log(
    `Not installed: ${list.map((t) => `${t.tool} (${t.part})`).join(", ")}: install each (its card has the line) or name it capped.`,
  );
}

/**
 * What the run's last check holds it to, said at the start: found out at the end, each of
 * these is done late, on the longest context of the run.
 */
function doneWhen(routing, briefFile) {
  return [
    // Whole paths, quoted: the line runs as printed, from any folder.
    `Done when this says valid: node ${quoted(path.join(HERE, "result-check.mjs"))} ${quoted(path.join(briefProject(briefFile), ".pomeranian", "result.json"))} --draft --brief ${quoted(path.resolve(briefFile))}`,
    "  It writes the record itself. Plan what it holds the run to into the build:",
    `  - the last measure exits 0${routing.surface === "public page" ? ", run with --page" : ""};`,
    `  - each Required tool shaped the build (the lead's by the lead), or is left out with "brief: <the brief's words>" or "not installed";`,
    "  - the review ran after the last change: the pomeranian-review skill, whose fresh judge saves .pomeranian/judge-<lens>.md.",
    ...routing.asked
      .filter((name) => CHECKS[name])
      .map((name) =>
        routing.askedInBrief.includes(name)
          ? `  - the ${name} asked for is on its part: node scripts/effect-check.mjs <url> --effect ${name} --part <selector> exits 0.`
          : `  - the ${name} asked for: write it in the brief's Asked line, so the record is held to node scripts/effect-check.mjs <url> --effect ${name} --part <selector>.`,
      ),
  ];
}

const BUDGETS = JSON.parse(readFileSync(new URL("../assets/budgets.json", import.meta.url), "utf8"));

/** How far the run is: minutes since its brief was first written, and measures taken, by the project's run record. */
function soFar(brief) {
  const { birthtimeMs, mtimeMs } = statSync(brief);
  let measures = 0;
  try {
    measures = JSON.parse(readFileSync(path.join(projectOf(brief), ".pomeranian", "measure-last.json"), "utf8")).count ?? 0;
  } catch {
    // not measured yet
  }
  return [Math.max(0, Math.round((Date.now() - (birthtimeMs || mtimeMs)) / 60_000)), measures];
}

/** The project's baseline (measure.mjs --before), as its counts and the checks that failed or warned; null without one. */
const baselineOf = beforeOf;

/** The project a brief belongs to: the folder that holds it, or the one above its .pomeranian folder. */
const projectOf = briefProject;

process.exitCode = main(process.argv.slice(2));
