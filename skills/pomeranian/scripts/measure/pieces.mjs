// Every piece inside every tool: the sections of a skill's own files, the entries of its
// libraries, the components of a registry, and the effect catalogue. `find` names the exact
// piece for what someone asked for (dithered text, a number that ticks up, a sheet that drags),
// with where it is and how to use it, so any agent is pointed at the example, not
// only at the tool. The pieces are read from the tools as installed: nothing here is written by hand.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EFFECTS, REGISTRY, registryTool, signal, toolDirs } from "./routing.mjs";

const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../assets");
/** Components of registries that live online, written by scripts/index-remote.mjs and kept with the skill. */
export const REMOTE = JSON.parse(readFileSync(path.join(ASSETS, "pieces-remote.json"), "utf8"));

const SKIP = new Set(["node_modules", ".git", "evals", "tests", "test", "__pycache__", "dist", "build"]);
const MAX_FILES = 400;
const clip = (text, n = 220) => {
  const flat = String(text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return flat.length > n ? `${flat.slice(0, n - 1)}…` : flat;
};

/** The folder of an installed skill, or null. */
export function skillFolder(id, dirs = toolDirs()) {
  for (const dir of dirs) if (existsSync(path.join(dir, id, "SKILL.md"))) return path.join(dir, id);
  return null;
}

/** The files of a folder worth reading for pieces: its Markdown and its library JSON, bounded. */
function filesOf(root) {
  const out = [];
  const walk = (dir, depth) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (out.length >= MAX_FILES || SKIP.has(entry.name) || entry.name.startsWith(".")) continue;
      const at = path.join(dir, entry.name);
      const isDir = entry.isDirectory() || (entry.isSymbolicLink() && statSync(at, { throwIfNoEntry: false })?.isDirectory());
      if (isDir) {
        if (depth < 3) walk(at, depth + 1);
      } else if (/\.md$/i.test(entry.name) && !/^(readme|license|changelog)/i.test(entry.name)) out.push(at);
      else if (/\.json$/i.test(entry.name) && /[\\/](library|catalog)[\\/]/i.test(at)) out.push(at);
    }
  };
  walk(root, 0);
  return out;
}

/** The pieces of one Markdown file: one per second-level section, or the whole file when it has none. */
export function markdownPieces(text, file) {
  const body = text.replace(/^---[\s\S]*?\n---\s*\n/, "");
  const title = body.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? path.basename(file, ".md");
  const sections = body.split(/^##\s+/m).slice(1);
  const lead = (chunk) =>
    chunk
      .split("\n")
      .slice(1)
      .find((line) => line.trim() && !/^(#|```|\||-{3})/.test(line.trim())) ?? "";
  if (!sections.length) return [{ title, where: file, summary: clip(lead(`x\n${body.replace(/^#.*$/m, "")}`)) }];
  // A section that only lists or sets up the others is not a piece.
  const kept = sections.filter((chunk) => !/^(table of )?contents\b|^setup\b|^install/i.test(chunk.trim()));
  return kept.map((chunk) => {
    const heading = chunk.split("\n")[0].trim();
    return { title: `${title}: ${heading}`, where: `${file}#${heading}`, summary: clip(lead(chunk)) };
  });
}

/** The pieces of a library file: one per entry that has a name or an id. */
export function libraryPieces(text, file) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  const list = Array.isArray(data) ? data : Object.values(data).find(Array.isArray);
  if (!Array.isArray(list)) return [];
  return list
    .filter((entry) => entry && typeof entry === "object" && (entry.name || entry.id || entry.title))
    .map((entry) => {
      const name = entry.name ?? entry.title ?? entry.id;
      const words = Object.entries(entry)
        .filter(([key, value]) => key !== "name" && key !== "id" && (typeof value === "string" || Array.isArray(value)))
        .map(([, value]) => (Array.isArray(value) ? value.filter((v) => typeof v === "string").join(" ") : value))
        .join(" · ");
      return { title: `${path.basename(file, ".json")}: ${name}`, where: `${file}#${entry.id ?? name}`, summary: clip(words) };
    });
}

const GUIDE = path.join(ASSETS, "../references");
/** The id the guide's own rules are found under. */
export const OWN = "pomeranian";

/**
 * The guide's own rules as pieces: every rule of every section of `dir` (a line of a list,
 * named by the words it leads with in bold, else by its section). A question about what the
 * person does (the unit of an undo, what leaves the device on an export) is answered by a
 * rule, not by a component: without these the search could only offer an effect.
 */
export function guidePieces(dir = GUIDE) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .flatMap((name) => {
      const file = path.join(dir, name);
      const body = readFileSync(file, "utf8").replace(/^---[\s\S]*?\n---\s*\n/, "");
      const doc = body.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? path.basename(name, ".md");
      return body
        .split(/^##\s+/m)
        .slice(1)
        .flatMap((chunk) => {
          const heading = chunk.split("\n")[0].trim();
          const use = `read ${file} (${heading})`;
          return chunk
            .split(/^- /m)
            .slice(1)
            .map((rule) =>
              rule
                .split(/\n(?=\S)/)[0]
                .replace(/\s+/g, " ")
                .trim(),
            )
            .map((rule) => {
              const lead = rule.match(/^\*\*(.+?)[.:,]?\*\*/)?.[1];
              return {
                tool: OWN,
                title: `${doc}: ${lead ?? heading}`,
                where: `${file}#${heading}/${rule.slice(0, 40)}`,
                summary: clip(rule.replace(/\*\*/g, ""), 300),
                use,
              };
            });
        });
    });
}

/** The registry tools that offer `tool` as a part of their own. */
const parentsOf = (tool) => REGISTRY.filter((p) => p.with?.includes(tool.id) || p.sections?.some((x) => x.tool === tool.id));

/**
 * False when the registry routes `id` only on signals that this brief does not set (a
 * showcase component on a screen people work in, a film tool where nothing is filmed). A tool
 * with no signals of its own goes where the tools that offer it go; the guide always applies.
 */
export function fits(id, context, seen = new Set()) {
  const tool = registryTool(id);
  if (!tool || seen.has(tool.id)) return true;
  seen.add(tool.id);
  if (tool.when?.length) return tool.when.some((w) => signal(w, context));
  const parents = parentsOf(tool);
  return !parents.length || parents.some((p) => fits(p.id, context, seen));
}

/** How a piece is used: the skill loaded and the file read, or the registry's install line. */
const useOf = (tool, where) =>
  `load the ${tool.id} skill and read ${where.split("#")[0]}${where.includes("#") ? ` (${where.split("#")[1]})` : ""}`;

/** Every piece of every installed skill in the registry, the online registries' components, and the effect catalogue. */
export function pieces(dirs = toolDirs()) {
  const out = [];
  for (const tool of REGISTRY) {
    if (tool.kind !== "skill") continue;
    const root = skillFolder(tool.id, dirs);
    if (!root) continue;
    for (const file of filesOf(root)) {
      const text = readFileSync(file, "utf8");
      const found = file.endsWith(".json") ? libraryPieces(text, file) : markdownPieces(text, file);
      for (const piece of found) out.push({ tool: tool.id, ...piece, use: useOf(tool, piece.where) });
    }
  }
  // Every registry tool is a piece of its own, and so is each part it lists: a tool whose files
  // cannot be read (built into the agent, a package, a server) is still found by what it is for.
  for (const tool of REGISTRY) {
    const install = tool.install ? `; ${tool.install}` : "";
    out.push({
      tool: tool.id,
      title: tool.label,
      where: "assets/tools.json",
      summary: clip(`${tool.part}. ${tool.practice}`, 300),
      use: `the ${tool.id} card: route.mjs --tool ${tool.id}${install}`,
    });
    for (const section of tool.sections ?? [])
      out.push({
        tool: tool.id,
        title: `${tool.label}: ${section.name}`,
        where: "assets/tools.json",
        summary: clip(section.action),
        use: `the ${tool.id} card, its ${section.name}: route.mjs --tool ${tool.id}${install}`,
      });
  }
  out.push(...guidePieces());
  for (const piece of REMOTE.pieces) out.push(piece);
  for (const effect of EFFECTS)
    out.push({
      tool: registryTool(effect.tool)?.id ?? effect.tool,
      title: `effect: ${effect.name}`,
      where: "assets/effects.json",
      summary: clip(`${effect.words.join(", ")}. ${effect.practice}`, 300),
      use: `the ${effect.tool} practice for ${effect.name}${effect.also ? `; or ${clip(effect.also, 160)}` : ""}`,
      not: effect.not,
    });
  return out;
}

/** A word without its plural or verb ending, a doubled last letter made single ("pinning" and "pin" meet). */
const stem = (word) => {
  const cut = word.length > 4 ? word.replace(/(ing|ed|es|s)$/, "") : word;
  return (cut.length > 2 ? cut : word).replace(/([b-df-hj-np-tv-z])\1$/, "$1");
};

const STOP = new Set(
  "a an the of on in to for and or with my our your it its is are be that this which what as at by from without see sees was were not".split(
    " ",
  ),
);
// A request's scaffolding ("I want this on the website, done with…") names the ask and its
// surface, never the piece that answers it: left out of a query that has other words.
const ASK = new Set("we want need done website site happen choos".split(" "));
/** The words of a text, lower case, a plural or a verb ending taken off. */
export const words = (text) =>
  String(text ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);

/** A filter keeping the best piece of each file: a recipe's sections are one answer, not five. */
const onePerFile = () => {
  const seen = new Set();
  return (hit) => {
    // A section of the guide is one answer too: two rules of one section say one thing.
    const file =
      hit.tool === OWN
        ? hit.where.split("/").slice(0, -1).join("/")
        : hit.where.split("#")[0] + (hit.where.startsWith("assets/") ? hit.title : "");
    return !seen.has(file) && seen.add(file);
  };
};

// At most two answers from one tool: a library of a hundred recipes never fills the top alone,
// so the tools that also make it are seen beside it.
const twoPerTool = () => {
  const count = new Map();
  return (hit) => {
    const n = (count.get(hit.tool) ?? 0) + 1;
    count.set(hit.tool, n);
    return n <= 2;
  };
};

/**
 * The pieces that best answer `want`, best first, one per file: each query word scores by how
 * rare it is across all pieces. The tool's own "not" travels with each answer, for the reader
 * to weigh: the agent chooses, this only finds. Each answer carries `met`, the words of the
 * request it shares, so a caller can say which words nothing answered. With a brief's
 * `context`, a piece of a tool the registry does not route for that brief is left out.
 */
/** The words of a request that are searched for: its scaffolding left out when other words remain. */
export function asked(want) {
  const said = [...new Set(words(want))];
  const kept = said.filter((w) => !ASK.has(w));
  return kept.length ? kept : said;
}

// How much the share of the asked words an answer has counts: enough to break near ties, never enough to
// put two plain words above the one rare word that names the thing.
const SHARE = 0.2;

// A name that is a sentence joined by hyphens ("brush-underline-draws-under-key-phrases") is the entry's
// whole description, not a name: its words weigh as a summary's do.
const SLUG = /(^|: )[a-z0-9]+(-[a-z0-9]+){3,}$/;

export function find(want, all = pieces(), count = 5, context = null) {
  const query = asked(want);
  if (!query.length) return [];
  const docs = all.map((piece) => ({ piece, title: new Set(words(piece.title)), body: new Set(words(`${piece.summary} ${piece.tool}`)) }));
  const df = new Map(query.map((w) => [w, docs.filter((d) => d.title.has(w) || d.body.has(w)).length]));
  const idf = (w) => Math.log(1 + docs.length / (1 + df.get(w)));
  return (
    docs
      .map(({ piece, title, body }) => {
        // A rare word weighs far more than a common one (cubed), twice in a title: "dither" in a
        // name beats "text" and "animation" in a summary. An answer that has more of what was
        // asked weighs a little more (SHARE): one rare word alone does not beat three plain ones.
        const met = query.filter((w) => title.has(w) || body.has(w));
        const bonus = SLUG.test(piece.title) ? 1 : 2;
        const score = met.reduce((sum, w) => sum + idf(w) ** 3 * (title.has(w) ? bonus : 1), 0) * (met.length / query.length) ** SHARE;
        return { ...piece, not: piece.not ?? registryTool(piece.tool)?.not ?? "", score: Math.round(score * 100) / 100, met };
      })
      .filter((hit) => hit.score > 0)
      .filter((hit) => !context || fits(hit.tool, context))
      // A tie goes to the effect catalogue and installed tools' own files before an online catalogue's row.
      .sort((a, b) => b.score - a.score || Number(/^https?:/.test(a.where)) - Number(/^https?:/.test(b.where)))
      .filter(onePerFile())
      .filter(twoPerTool())
      .slice(0, count)
  );
}
