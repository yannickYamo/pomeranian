// pomeranian: the result drafted from what the scripts already hold (result-check.mjs --draft):
// the measure's record, the route, the receipts on disk and the run gate's record of the
// skills loaded. Writing these by hand cost more turns than the judgment the result is for,
// so only that is left to the agent: the verdict's words, the open items, each tool's receipt.

import fs from "node:fs";
import path from "node:path";
import { required, verdictOf } from "./result-rules.mjs";
import { meets, route } from "./routing.mjs";

// What only the agent knows: kept as written, empty in a first draft.
const LISTS = ["blockers", "open_decisions", "decided", "assumed", "not_verified", "shots", "files_written"];
// What is left to the agent, with the shape of each, so no turn is spent finding it.
export const YOURS = [
  'blockers, assumed, not_verified, shots, files_written: ["..."]',
  'open_decisions: [{"question", "default", "undo"}]',
  'decided: [{"what", "undo"}]',
  'coverage {"walked", "of"}: drafted as every measured state walked, lower "walked" and name the rest in not_verified',
  'a tool left out: skipped_why "brief: <four or more of the brief\'s own words>" or "not installed"',
].join("; ");
// The run gate's record of the skills and commands a session loaded: the receipt of a tool it saw run.
const SEEN = path.join(".pomeranian", "tool-use.json");

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
};

/**
 * What the agent already wrote in `file`. A result that is there but does not parse (a
 * trailing comma) is moved beside itself, so a draft never writes over work it could not read.
 */
function previousOf(file) {
  if (!fs.existsSync(file)) return { previous: {}, aside: null };
  const previous = readJson(file);
  if (previous && typeof previous === "object") return { previous, aside: null };
  const aside = `${file}.unreadable`;
  fs.renameSync(file, aside);
  return { previous: {}, aside };
}

/** The files in `dir` whose name matches, newest last, each as a path from the project. */
function receiptsIn(dir, pattern, root) {
  try {
    return fs
      .readdirSync(dir)
      .filter((name) => pattern.test(name))
      .map((name) => path.join(dir, name))
      .sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs)
      .map((file) => path.relative(root, file));
  } catch {
    return [];
  }
}

/** A required routed tool as a ledger entry: ran when the session loaded it, with the commands it was called with. */
function entryOf(routed, loaded) {
  const entry = { tool: routed.tool, part: routed.part, why: routed.why.split(/(?<=[.;])\s/)[0] };
  if (!routed.installed) return { ...entry, ran: false, skipped_why: "not installed" };
  if (!loaded.has(routed.tool)) return { ...entry, ran: false, skipped_why: "" };
  const commands = (routed.commands ?? []).filter((cmd) => loaded.has(`${routed.tool} ${cmd}`));
  return { ...entry, ran: true, ...(commands.length ? { commands } : {}), receipt: SEEN };
}

/**
 * The result: `previous` (what the agent already wrote) kept, and every field the scripts
 * hold set from them. A tool is drafted as ran only when `loaded` (the skills and commands
 * the run gate saw loaded) shows it, so the draft claims nothing the gate cannot prove.
 */
export function draftResult({ previous = {}, record, routing, briefText = "", receipts = {}, loaded = new Set(), elapsed = null }) {
  const judges = receipts.judges ?? [];
  const ship = Boolean(judges.length) && judges.every((j) => j.verdict === "ship") && record?.exit === 0;
  const verdict = previous.verdict ?? (ship ? "ship" : "not yet");
  const effort = /effort\W+(quick|layout|standard|thorough)\b/i.exec(briefText)?.[1].toLowerCase();
  // An entry written as not run, or without its commands, before the tool was used is set
  // again from what the gate saw since: the ledger never says less than the session did.
  const ledger = (previous.tools ?? []).map((entry) => {
    const routed = (routing?.tools ?? []).find((row) => meets(entry, row));
    const seen = routed && loaded.has(routed.tool) ? entryOf(routed, loaded) : null;
    if (!seen) return entry;
    const kept = Object.fromEntries(Object.entries(entry).filter(([key]) => key !== "skipped_why"));
    const commands = [...new Set([...(entry.commands ?? []), ...(seen.commands ?? [])])];
    return { ...kept, ran: true, ...(commands.length ? { commands } : {}), receipt: entry.receipt?.trim() || seen.receipt };
  });
  // A state is measured once per width: the walk covered as many as one width holds.
  const walked = record?.states && record.widths?.length ? Math.round(record.states / record.widths.length) : null;
  const drafted = (routing?.tools ?? [])
    .filter((routed) => required(routed) && !ledger.some((entry) => meets(entry, routed)))
    .map((routed) => entryOf(routed, loaded));
  return {
    ...previous,
    verdict,
    address: record?.url ?? previous.address ?? "",
    ...Object.fromEntries(LISTS.map((key) => [key, previous[key] ?? []])),
    measure_exit: record ? record.exit : null,
    self_reviewed: !judges.length,
    rounds: previous.rounds ?? 1,
    stopped_by: previous.stopped_by ?? (verdict === "ship" ? "ship" : "round limit"),
    ...(effort ? { effort } : {}),
    tools: [...ledger, ...drafted],
    ...(previous.coverage || !walked ? {} : { coverage: { walked, of: walked } }),
    receipts: {
      ...previous.receipts,
      ...(record ? { measure: receipts.measure } : {}),
      ...(judges.length ? { judges: judges.map((j) => j.file) } : {}),
      ...(receipts.review ? { review: receipts.review } : {}),
      ...(receipts.brief ? { brief: receipts.brief } : {}),
    },
    cost: { tokens: null, agents_started: receipts.agents ?? 0, ...previous.cost, elapsed_ms: elapsed },
  };
}

/** Drafts `file` from the project it belongs to and the brief, writes it, and returns what is left to the agent. */
export function writeDraft(file, briefFile) {
  const dir = path.dirname(path.resolve(file));
  const root = path.basename(dir) === ".pomeranian" ? path.dirname(dir) : dir;
  const briefText = fs.readFileSync(briefFile, "utf8");
  const measure = path.join(root, ".pomeranian", "measure-last.json");
  const use = readJson(path.join(root, ".pomeranian", "tool-use.json"));
  const judges = receiptsIn(path.join(root, ".pomeranian"), /^judge.*\.md$/, root);
  const { previous, aside } = previousOf(file);
  const result = draftResult({
    previous,
    record: readJson(measure),
    routing: route(briefText),
    briefText,
    receipts: {
      measure: path.relative(root, measure),
      judges: judges.map((j) => ({ file: j, verdict: verdictOf(path.join(root, j)) })),
      review: receiptsIn(path.join(root, ".pomeranian", "runs"), /\.jsonl$/, root).at(-1),
      brief: path.relative(root, path.resolve(briefFile)),
      agents: Math.max(0, (use?.agents?.length ?? 1) - 1),
    },
    loaded: new Set((use?.agents ?? []).flatMap((agent) => [...(agent.read ?? []), ...(agent.parts ?? [])])),
    elapsed: Math.round(Date.now() - (fs.statSync(briefFile).birthtimeMs || fs.statSync(briefFile).mtimeMs)),
  });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(result, null, 1)}\n`);
  const lost = aside ? `${file} was not readable JSON: it is kept as ${aside}, copy what you wrote back from it. ` : "";
  return `${lost}drafted ${file} from the measure's record, the route and the receipts; what you wrote is kept. Yours, in these shapes: ${YOURS}.`;
}
