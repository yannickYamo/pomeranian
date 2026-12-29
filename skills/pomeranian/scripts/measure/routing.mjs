// Which design tools a filled brief calls, and why: the routing route.mjs prints and
// result-check.mjs holds a run's tool ledger to. The table mirrors references/tools.md; a
// unit test keeps every name in it present there.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { momentsServed, withMoments } from "./moments.mjs";

/**
 * The brief's "- **Label:** value" lines, keyed by lower-case label, placeholders (<…>)
 * dropped. A label without bold or without a list marker ("- Job: …", "Register: …") reads
 * the same, so a brief filled loosely still routes.
 */
// Where a project's brief is, in the order looked: the project's own BRIEF.md, then the run's folder, then the names used before.
export const BRIEFS = ["BRIEF.md", path.join(".pomeranian", "BRIEF.md"), path.join(".pomeranian", "brief.md"), "brief.md"];

/** The brief of the project in `folder`, or null. */
export const briefIn = (folder) => BRIEFS.map((name) => path.join(folder, name)).find((file) => existsSync(file)) ?? null;

export function readBrief(text) {
  const fields = {};
  let key = null;
  for (const line of String(text).split("\n")) {
    const field = /^\s*(?:[-*]\s+)?(\*\*)?([A-Za-z][A-Za-z ,'()/-]{0,40}?)(?::\*\*|\*\*:|:)\s*(.*)$/.exec(line);
    if (field && (field[1] || !/^\s*\*\*/.test(line))) {
      key = field[2].trim().toLowerCase();
      fields[key] = field[3];
    } else if (key && /^\s+\S/.test(line)) fields[key] += ` ${line.trim()}`;
    else key = null;
  }
  for (const k of Object.keys(fields))
    fields[k] = fields[k]
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  return fields;
}

const short = (text, n = 70) => (text.length > n ? `${text.slice(0, n - 1).trimEnd()}…` : text);

// The Needs line's words (assets/BRIEF.md), each to the signal it sets.
const NEEDS = {
  picture: /\bpictures?\b/,
  motion: /\bmotion\b/,
  gestures: /\bgestures?\b/,
  forms: /\bforms?\b/,
  chart: /\bcharts?\b/,
  widget: /\b(dialogs?|tables?)\b/,
  ai: /\b(a )?model\b/,
  cinematic: /\bscroll story\b/,
  demo: /\b(product )?demo\b/,
  existing: /\bexisting( product)?\b/,
  figures: /\b(live )?figures?\b/,
  firstRun: /\b(first run|onboarding)\b/,
  film: /\b(a )?(film|video)\b/,
  explainer: /\b(an )?(explainer|how (?:it|this|they) works?|what[- ]if)\b/,
  native: /\b(a )?native app\b|\breact native\b|\bexpo\b/,
};

// The words a brief without a Needs line is read for: a guess from its vocabulary.
const GUESS = {
  existing: /\b(existing|redesign\w*)\b/i,
  motion: /\b(motion|animat\w*|transitions?|scroll\w*|stagger\w*|entrances?|slides?|rolls?|springs?|bounces?|fades?)\b/i,
  gestures: /\b(drag\w*|swipe\w*|sheets?|drawers?|fling\w*)\b/i,
  forms: /\b(forms?|fields?|inputs?|sign[- ]?ups?|checkouts?|entry|entries)\b/i,
  chart: /\b(charts?|graphs?|trends?|sparklines?|plots?)\b/i,
  widget: /\b(tables?|combobox\w*|dialogs?|menus?|modals?)\b/i,
  ai: /\b(LLM|language model|chat\w*|assistant|copilot|prompts?|streamed|streaming)\b/i,
  cinematic: /\b(cinematic|scroll(?:ytelling| story| scenes?)|parallax)\b/i,
  demo: /\b(demo|product (?:shot|tour|is the picture))\b/i,
  film: /\b(film|video|launch reel)\b/i,
  explainer: /\b(explainer|walkthrough of how|shows? how (?:it|this|they) works?)\b/i,
  native: /\b(react native|expo|native (?:ios|android) app|ios and android app)\b/i,
  figures: /\b(live figures?|counters?|totals? (?:that )?(?:update|tick|change)s?)\b/i,
  firstRun: /\b(first run|onboarding|first[- ]time)\b/i,
};

/**
 * What the brief says the work is and needs: the surface from Register, the job from Job,
 * the delight moment, and the needs from the Needs line. Without a filled Needs line the
 * needs are guessed from the brief's words, and `guessed` says so.
 */
export function contextOf(text) {
  const f = readBrief(text);
  // The register is the line's value; an aside in brackets ("not a showcase") is not it.
  const register = (f.register ?? "").toLowerCase().replace(/\(.*$/, "");
  // A showcase is a public page whose experience is the argument: it calls the scroll and 3D tools.
  const showcase = /showcase/.test(register);
  const surface =
    showcase || /public page/.test(register) ? "public page" : /visited/.test(register) ? "visited" : register ? "app screen" : "unknown";
  const delight = f["delight moment"] ?? "";
  const needs = (f.needs ?? "").toLowerCase();
  const reference = Boolean(f.reference && !/^none\b/i.test(f.reference.trim()));
  const context = { surface, showcase, reference, job: (f.job ?? "").split(/[:;]/)[0].trim() || "unknown", delight, guessed: !needs };
  if (needs) {
    for (const [signal, re] of Object.entries(NEEDS)) context[signal] = re.test(needs);
    if (showcase) Object.assign(context, { picture: true, motion: true, cinematic: true });
    return context;
  }
  const all = Object.values(f).join(" ");
  for (const [signal, re] of Object.entries(GUESS)) context[signal] = re.test(all);
  context.ai ||= /\bAI\b/.test(all);
  // "none: the working element" is a work screen's World line: it asks for no picture.
  const named = (line) => Boolean(line && !/^none\b/i.test(line.trim()));
  context.picture = named(f.world) || named(f.visuals);
  // A delight moment is not a motion need: most delight is work removed. Motion is read from the words.
  if (showcase) Object.assign(context, { picture: true, motion: true, cinematic: true });
  return context;
}

// tool: its folder name where installed; label: its name in tools.md; when: the reason it
// is called in this context, or nothing.
export const TABLE = [
  {
    tool: "impeccable",
    label: "Impeccable",
    when: (c) =>
      c.surface === "public page" && !c.existing
        ? [
            "critique",
            "every build, as the skill: `impeccable` overdrive (or delight, bolder) for the signature moment, then in the review layout, typeset, critique and polish; detect scans; Taste's direction binds on a new public page",
          ]
        : [
            "directions",
            `${c.existing ? "an existing product or site" : `an ${c.surface === "visited" ? "app visited" : "app screen"}`}: as the skill, builds code-first from its direction contract; in the review layout, typeset, critique and polish; detect scans`,
          ],
  },
  {
    tool: "design-taste-frontend",
    label: "Taste",
    when: (c) =>
      c.surface !== "public page"
        ? ["critique", "an app screen, as the skill: its app run advises beside Impeccable"]
        : c.existing || c.reference
          ? [
              "critique",
              c.reference
                ? "a reference is the direction: as the skill, its critique of the build beside the reference; its check scans, no deal"
                : "a public page, as the skill: its critique on the screenshots; its check scans",
            ]
          : [
              "directions",
              "a new public page, as the skill: it deals the direction, its look-and-fix critique on the build; its check scans",
            ],
  },
  {
    // Any picture tool the builder has meets this row: the ledger names the one it used.
    tool: "picture",
    label: "picture tool",
    anyTool: true,
    when: (c) =>
      c.picture
        ? [
            "picture",
            c.surface === "app screen" || c.surface === "unknown"
              ? "the working element made by a picture tool, the data on top in real text"
              : "the main picture made by a picture tool (a painting or photo by the caller's image tool), never hand-drawn strokes; judged on a screenshot",
          ]
        : null,
  },
  {
    tool: "transitions-dev",
    label: "transitions-dev",
    // Web motion: a native app's is Animate Expo's.
    when: (c) =>
      c.native
        ? null
        : c.ai
          ? ["motion", "thinking and streaming states around a model"]
          : c.motion
            ? ["motion", "component and view transitions"]
            : null,
  },
  {
    tool: "choreograph",
    label: "choreograph",
    // A screen worked in all day has no entrance: only its view swaps and sheets move together.
    when: (c) =>
      c.surface === "app screen" || c.surface === "unknown"
        ? c.motion || c.gestures
          ? ["motion", "view swaps and sheets move as one, never an entrance"]
          : null
        : c.picture && c.motion
          ? ["motion", "the world's picture and the first screen enter as one"]
          : null,
  },
  { tool: "gestures", label: "gestures", when: (c) => (c.gestures && !c.native ? ["motion", "a drag, swipe or sheet"] : null) },
  {
    tool: "epic-design",
    label: "epic-design",
    when: (c) =>
      c.surface !== "public page" || !c.cinematic
        ? null
        : c.showcase
          ? ["signature", "a showcase: effects.md from the Bar sites, smooth scroll, parallax layers, an entrance per act"]
          : ["signature", "a cinematic scroll page"],
  },
  {
    tool: "gsap-scrolltrigger",
    label: "gsap-scrolltrigger",
    when: (c) => (c.cinematic ? ["signature", "a scroll story: pinned and scrubbed scenes, text that fills as it scrolls"] : null),
  },
  {
    tool: "stageshow",
    label: "stageshow",
    when: (c) => (c.surface === "public page" && c.demo ? ["demo", "the product's own UI is the picture"] : null),
  },
  { tool: "dataviz", label: "dataviz", when: (c) => (c.chart ? ["chart", "a chart that reads right"] : null) },
  {
    tool: "accessibility",
    label: "accessibility",
    when: (c) => {
      const what = [
        c.forms && "a form",
        c.widget && "a table, menu or dialog",
        c.gestures && "a gesture",
        c.ai && "streamed answers",
      ].filter(Boolean);
      return what.length ? ["accessibility", `a complex widget: ${what.join(", ")}`] : null;
    },
  },
  {
    tool: "break-ui",
    label: "break-ui",
    when: (c) =>
      c.forms || c.widget ? ["hostile content", "user-entered content: worst-case data, walked, never a shipped toggle"] : null,
  },
  {
    // The browser makers' current platform practice: models learned older patterns.
    tool: "modern-web-guidance",
    label: "Modern Web Guidance",
    // The web platform's guide: a native app has no HTML or CSS to check.
    when: (c) =>
      !c.native && [
        "platform",
        c.existing
          ? "what exists: its search for each failed or hand-rolled pattern; legacy-scan on the source when there is one"
          : "every build: its search before each pattern is written (dialog, menu, form, scroll, images), then checked against it",
      ],
  },
  {
    tool: "make-interfaces-feel-better",
    label: "make-interfaces-feel-better",
    when: () => ["polish", "every finish: alignment, radii, wrapping, hit areas"],
  },
  {
    tool: "emil-design-eng",
    label: "emil-design-eng",
    // It builds each animation too (Emil's animate skill is part of it now).
    when: (c) => [
      "polish",
      `every finish, after make-interfaces-feel-better: interaction details${
        c.motion && !c.native
          ? `, and first each animation decided in order (${c.delight ? `the delight moment: ${short(c.delight)}` : "the brief names motion"})`
          : ""
      }`,
    ],
  },
];

// Folders named skills under the plugins folder, a few levels down, never in node_modules or .git.
function pluginSkillDirs(root, depth = 7) {
  const found = [];
  const walk = (dir, left) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      const at = path.join(dir, entry.name);
      if (entry.name === "skills") found.push(at);
      else if (left > 0) walk(at, left - 1);
    }
  };
  walk(root, depth);
  return found;
}

/** Where installed tools are looked for: $POMERANIAN_TOOLS_DIR when set, else the agent's skills folders. */
export function toolDirs(env = process.env) {
  if (env.POMERANIAN_TOOLS_DIR) return env.POMERANIAN_TOOLS_DIR.split(path.delimiter).filter(Boolean);
  const home = os.homedir();
  const agents = [".agents", ".claude", ".codex", ".cursor", ".gemini", ".grok"];
  const inProject = agents.map((dir) => path.join(process.cwd(), dir, "skills"));
  // Claude Code with its own home (CLAUDE_CONFIG_DIR) loads only that home's skills and the project's.
  const config = env.CLAUDE_CONFIG_DIR;
  if (config) return [path.join(config, "skills"), ...inProject, ...pluginSkillDirs(path.join(config, "plugins"))];
  // Any agent's skills folder, the shared .agents one first, in the home and in the project.
  return [...agents.map((dir) => path.join(home, dir, "skills")), ...inProject, ...pluginSkillDirs(path.join(home, ".claude", "plugins"))];
}

const isFile = (at) => {
  try {
    return statSync(at).isFile();
  } catch {
    return false;
  }
};

/** The effect catalogue (assets/effects.json): what a user may name, its tool and practice. */
export const EFFECTS = JSON.parse(
  readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../assets/effects.json"), "utf8"),
).effects;

/** The registry (assets/tools.json): its tools, the signals, UX principles and artifacts they are defined by. */
export const REGISTRY_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../assets/tools.json");
export const REGISTRY_FILE = JSON.parse(readFileSync(REGISTRY_PATH, "utf8"));

/**
 * A tool's card as its installed copy is laid out. A command or a section that names a
 * `file` of the tool is for the versions that have that file: with the tool installed,
 * those it lacks are left out; with none installed, the first of each name stands (the
 * current layout). So a card never points a run at a file its copy does not have.
 */
export function fitted(card, folder) {
  const fit = (list) => {
    if (!list?.some((x) => x.file)) return list;
    const has = (x) => !x.file || existsSync(path.join(folder, x.file));
    const kept = folder ? list.filter(has) : list;
    return kept.filter((x, at) => kept.findIndex((y) => y.name === x.name) === at);
  };
  const [commands, sections] = [fit(card.commands), fit(card.sections)];
  return commands === card.commands && sections === card.sections ? card : { ...card, commands, sections };
}

export const REGISTRY = REGISTRY_FILE.tools.map((card) =>
  fitted(
    card,
    toolDirs()
      .map((dir) => path.join(dir, card.id))
      .find((folder) => existsSync(path.join(folder, "SKILL.md"))) ?? null,
  ),
);
export const PRINCIPLES = REGISTRY_FILE.principles;
export const ARTIFACTS = REGISTRY_FILE.artifacts;

const norm = (name) =>
  String(name)
    .replace(/`/g, "")
    .toLowerCase()
    .replace(/\(.*$/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** The registry entry a ledger name means: its id, its label, an alias, or the label's first name. */
export function registryTool(name) {
  const n = norm(name);
  if (!n) return null;
  const names = (t) => [t.id, t.label, ...(t.aliases ?? [])].map(norm);
  return (
    REGISTRY.find((t) => names(t).includes(n)) ??
    REGISTRY.find((t) => norm(t.label).split(" with ")[0] === n || norm(t.label).split(", ")[0] === n || n.startsWith(`${norm(t.id)} `)) ??
    null
  );
}

/** Whether a skill is installed in one of these skills folders, or built into the agent (the registry's builtin). */
export function installedSkill(tool, dirs = toolDirs()) {
  return dirs.some((dir) => callable(path.join(dir, tool, "SKILL.md"))) || Boolean(registryTool(tool)?.builtin);
}

/** A skill file an agent can start: one its owner reserved for a person's own command is, to a run, not installed. */
function callable(file) {
  if (!isFile(file)) return false;
  const head = readFileSync(file, "utf8").split(/^---\s*$/m)[1] ?? "";
  return !/^disable-model-invocation:\s*true\b/m.test(head);
}

/** Installed tools deliberately not conducted, each with why (assets/tools.json). */

// Every field a registry entry may have; the card shows each, so none is declared and unread.
export const FIELDS = [
  "builtin",
  "id",
  "label",
  "role",
  "part",
  "stage",
  "kind",
  "when",
  "serves",
  "takes",
  "gives",
  "with",
  "not",
  "practice",
  "install",
  "proof",
  "commands",
  "sections",
  "clashes",
  "ux",
  "aliases",
  "drawn",
];
export const STAGES = ["direction", "system", "build", "picture", "motion", "film", "review"];
export const ROLES = ["guide", "maker", "check", "refine"];

/** Whether a brief signal in a registry `when` holds in this context. */
export function signal(w, c) {
  // Signals joined by + must all hold ("existing+motion").
  if (w.includes("+")) return w.split("+").every((part) => signal(part, c));
  // A signal after "!" must not hold ("always+!native": every build but a native app's).
  if (w.startsWith("!")) return !signal(w.slice(1), c);
  if (w === "always") return true;
  if (w === "new public page") return Boolean(c.newPublic);
  if (w === "public page" || w === "app screen" || w === "visited")
    return c.surface === w || (w === "app screen" && c.surface === "unknown");
  if (w === "delight") return Boolean(c.delight);
  if (w === "first run") return Boolean(c.firstRun);
  if (w === "phone") return Boolean(c.phone);
  return Boolean(c[w]);
}

const conditionOf = (x) => (x.when ? `when ${x.when.join(", ")}` : `if ${x.if}`);
// A tool the routing table routes: its signals bound it, the table's reading of the context narrows them.
const calledWhen = (t) =>
  `${t.when.join(", ") || "through the tool it belongs with"}${TABLE.some((r) => r.tool === t.id) ? " (narrowed by the routing table)" : ""}`;

/** One registry entry as the conductor reads it before using the tool. */
export function toolCard(t) {
  const proof = Object.entries(t.proof)
    .map(([k, v]) => `${k} ${Array.isArray(v) ? v.join(" or ") : v}`)
    .join("; ");
  return [
    `${t.id}: ${t.label} (${t.role}, ${t.kind}${t.drawn ? ", drawn in code: never a public page's hero" : ""})`,
    `  part: ${t.part}; stage in the chain: ${t.stage}; called when: ${calledWhen(t)}; its rules: references/${t.ux}`,
    `  practice: ${t.practice}`,
    `  not: ${t.not}`,
    `  install: ${t.install}`,
    `  serves: ${t.serves.map((id) => PRINCIPLES.find((p) => p.id === id)?.name ?? id).join("; ")}`,
    `  takes ${t.takes.join(", ")}; gives ${t.gives.join(", ")}`,
    ...(t.with?.length ? [`  always with: ${t.with.join(", ")}`] : []),
    ...(t.clashes ?? []).map((c) => `  does not work with ${c.tool}: ${c.why}`),
    ...(t.commands ?? []).map((m) => `  command ${m.name} (${m.role}, ${m.stage}; ${conditionOf(m)}): ${m.practice}`),
    ...(t.sections ?? []).map(
      (x) => `  section ${x.name} (${x.kind}${x.tool ? ` → ${x.tool}` : ""}; ${conditionOf(x)}): ${x.action}${x.at ? ` [${x.at}]` : ""}`,
    ),
    ...(t.aliases?.length ? [`  also named: ${t.aliases.join(", ")}`] : []),
    `  shown by: ${proof}; the ledger entry names it with why it beats the floor and its receipt`,
  ].join("\n");
}

// The parts a context needs filled from the registry: the row is met by one of its options.
const CHOICES = [
  { part: "picture", parts: ["picture"], need: (c) => c.picture },
  { part: "type", parts: ["type"], need: (c) => c.newPublic },
  { part: "components", parts: ["components"], need: (c) => (c.forms || c.widget || c.gestures) && !c.native },
  { part: "native components", parts: ["native components"], need: (c) => c.native },
  { part: "ai states", parts: ["ai states"], need: (c) => c.ai },
  { part: "motion library", parts: ["motion library"], need: (c) => c.showcase || (c.motion && c.delight && c.surface !== "app screen") },
  { part: "scroll", parts: ["scroll"], ids: ["gsap"], need: (c) => c.cinematic || c.showcase },
  { part: "ground", parts: ["ground"], need: (c) => c.showcase },
  { part: "signature piece", parts: ["signature piece"], need: (c) => c.showcase || (c.delight && c.motion && c.surface !== "app screen") },
  { part: "chart library", parts: ["chart library"], need: (c) => c.chart },
  { part: "figures", parts: ["figures"], need: (c) => c.figures },
  { part: "reference", parts: ["reference"], need: (c) => c.reference },
  { part: "film", parts: ["film"], need: (c) => c.film },
  { part: "explainer", parts: ["explainer"], need: (c) => c.explainer && c.surface !== "app screen" },
];

// A part's options: the registry tools of its parts, and any named beside them (GSAP drives a scroll story too).
const inChoice = (choice, t) => choice.parts.includes(t.part) || Boolean(choice.ids?.includes(t.id));

/** The registry options for a part in this context: the entry's signals met, drawn ones off a public page. */
function options(choice, c, has) {
  const signals = (t) => t.when.some((w) => signal(w, c));
  return REGISTRY.filter(
    (t) =>
      inChoice(choice, t) &&
      signals(t) &&
      t.role === "maker" &&
      !(t.drawn && c.surface === "public page") &&
      (t.kind !== "skill" || has(t.id)),
  );
}

// The brief's lines where a look is named; the rest describe customers, whose words are not asks.
const LOOK_LINES = ["direction", "delight moment", "world", "visuals", "tools"];
const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The catalogue's effects named in these words, each once. */
export function namedEffects(words) {
  const text = String(words).toLowerCase();
  // "No dithering", "without a glow": a word turned down in its own clause is not an ask.
  const refused = (at) => /\b(no|not|without|never|avoid|don't|dont|nothing)\b[^.,;:!?\n]*$/.test(text.slice(Math.max(0, at - 40), at));
  const named = (w) => [...text.matchAll(new RegExp(`(^|[^a-z0-9])${escape(w)}(?=[^a-z0-9]|$)`, "g"))].some((m) => !refused(m.index));
  return EFFECTS.filter((e) => e.words.some(named));
}

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/**
 * Every other registry tool its context calls, as a row of its own: guides, checks and
 * refiners, and makers whose part is not chosen from options.
 */
function ownRows(tools, context, has) {
  const covered = new Set(tools.map((t) => registryTool(t.tool)?.id).filter(Boolean));
  const rows = [];
  for (const t of REGISTRY) {
    // A tool the code table routes is decided there alone.
    if (covered.has(t.id) || TABLE.some((r) => r.tool === t.id) || !t.when.some((w) => signal(w, context))) continue;
    if (t.role === "maker" && CHOICES.some((ch) => inChoice(ch, t))) continue;
    if (t.kind === "skill" && !has(t.id)) continue;
    rows.push({ tool: t.id, label: t.label, part: t.part, why: t.practice.split(/(?<=\.)\s/)[0], installed: true, card: t });
  }
  return rows;
}

/**
 * A row with its registry card, for an orchestrator reading --json; a skill with commands
 * (Impeccable, Taste) with the commands this context calls; and its tree.
 */
function withCard(row, context, has) {
  const card = registryTool(row.tool);
  if (!card) return;
  row.card = card;
  const commands = (card.commands ?? [])
    .filter((m) => (m.when ?? []).some((w) => signal(w, context)) && !(m.unless ?? []).some((w) => signal(w, context)))
    .map((m) => m.name);
  if (commands.length) Object.assign(row, { commands, why: `${row.why}; commands: ${commands.join(", ")}` });
  Object.assign(row, tree(card, context, has));
}

/**
 * A routed tool's tree in this context: the sections its card offers now (by signal), the
 * sections and commands on a condition the agent judges, the tools always used with it, and
 * every tool it reaches through them, down their own trees. A branch naming a skill that is
 * not installed is left out.
 */
function tree(card, context, has, seen = new Set([card?.id])) {
  if (!card) return {};
  const usable = (x) => !x.tool || registryTool(x.tool)?.kind !== "skill" || has(x.tool);
  const now = (card.sections ?? []).filter((x) => usable(x) && x.when?.some((w) => signal(w, context)));
  const onIf = [...(card.sections ?? []), ...(card.commands ?? [])].filter((x) => usable(x) && x.if);
  const reaches = [];
  for (const id of [...(card.with ?? []), ...[...now, ...onIf].map((x) => x.tool)]) {
    if (!id || seen.has(id)) continue;
    seen.add(id);
    reaches.push(id, ...(tree(registryTool(id), context, has, seen).reaches ?? []));
  }
  const served = momentsServed([...card.when, ...now.flatMap((x) => x.when)], context.moments ?? []);
  return {
    // A section that needs a fine pointer ships behind (hover: hover) and (pointer: fine), with a focus equivalent.
    ...(now.length && { sections: now.map((x) => (x.input ? `${x.name} (${x.input} only)` : x.name)) }),
    ...(served.length && { moments: served }),
    ...(onIf.length && { onCondition: onIf.map((x) => ({ name: x.name, if: x.if, ...(x.tool && { tool: x.tool }) })) }),
    ...(card.with?.length && { with: card.with }),
    ...(reaches.length && { reaches }),
  };
}

/** The UX principles this context calls, each with the routed tools that carry it out; each row gets the ones it serves. */
function principlesOf(tools, context) {
  const principles = PRINCIPLES.filter((p) => p.when.some((w) => signal(w, context))).map((p) => ({
    ...p,
    servedBy: tools.filter((t) => nodeOf(t).some((n) => n.serves.includes(p.id))).map((t) => t.tool),
  }));
  for (const t of tools) {
    const serves = [...new Set(nodeOf(t).flatMap((n) => n.serves))].filter((id) => principles.some((p) => p.id === id));
    if (serves.length) t.serves = serves;
  }
  return principles;
}

// The registry entries a routed row stands for: its card, or a part's options.
const nodeOf = (row) => (row.card ? [row.card] : (row.cards ?? []));

// What a command takes and gives at its stage (in the review, by its role).
const COMMAND_IO = {
  system: [["direction"], ["tokens"]],
  build: [["direction", "tokens"], ["components"]],
  picture: [["picture-spec", "tokens"], ["picture"]],
  motion: [["direction", "tokens", "components"], ["motion"]],
  check: [["build", "screens"], ["findings"]],
  refine: [["build", "findings"], ["build"]],
};

/**
 * The nodes of a routing: each routed tool, each option of a part (the one chosen runs), and,
 * for a tool whose routed commands run at another stage (Impeccable's review), a node per
 * stage and role of those commands.
 */
function graphNodes(tools) {
  const node = (id, c, extra = {}) => ({ id, stage: c.stage, role: c.role, takes: c.takes, gives: c.gives, ...extra });
  return tools.flatMap((t) => {
    // A part is one choice: its options sit together, at the earliest stage among them.
    if (!t.card) {
      const stage = STAGES[Math.min(...(t.cards ?? []).map((c) => STAGES.indexOf(c.stage)))];
      return (t.cards ?? []).map((c) => node(c.id, c, { optionOf: t.part, stage }));
    }
    const moved = (t.commands ?? []).map((name) => t.card.commands.find((m) => m.name === name)).filter((m) => m.stage !== t.card.stage);
    const groups = Object.groupBy(moved, (m) => `${m.stage} ${m.role}`);
    return [
      node(t.tool, t.card, t.with ? { with: t.with } : {}),
      ...Object.values(groups).map((ms) => {
        const [takes, gives] = COMMAND_IO[ms[0].stage === "review" ? ms[0].role : ms[0].stage] ?? [t.card.takes, t.card.gives];
        return { id: `${t.tool} ${ms.map((m) => m.name).join(", ")}`, stage: ms[0].stage, role: ms[0].role, takes, gives };
      }),
    ];
  });
}

/**
 * The living graph of a routing: its nodes, an edge where one node gives what a node at a later
 * step takes (else the brief, the builder or measure.mjs gives it), and per stage the steps:
 * guides and makers together, then the checks together, then each refiner in turn, in registry
 * order. Defined here; whoever conducts (the conductor or a pipeline) runs it.
 */
export function graph(tools) {
  const nodes = graphNodes(tools);
  const at = (stage, roles) => nodes.filter((n) => n.stage === stage && roles.includes(n.role)).map((n) => n.id);
  const layers = STAGES.map((stage) => ({
    stage,
    steps: [at(stage, ["guide", "maker"]), at(stage, ["check"]), ...at(stage, ["refine"]).map((id) => [id])].filter((x) => x.length),
  })).filter((l) => l.steps.length);
  // A node's place in the run: its stage, then its step in the stage.
  const order = new Map(layers.flatMap((l) => l.steps.flatMap((ids, i) => ids.map((id) => [id, STAGES.indexOf(l.stage) * 100 + i]))));
  // A node feeds one at a later step, or one beside it unless both refine (each refines in turn).
  const before = (n, to) => order.get(n.id) < order.get(to.id) || (order.get(n.id) === order.get(to.id) && to.role !== "refine");
  const external = ARTIFACTS.filter((a) => a.from);
  const edges = [];
  for (const to of nodes)
    for (const artifact of to.takes) {
      const from = nodes.filter((n) => n !== to && n.gives.includes(artifact) && before(n, to));
      if (from.length) for (const f of from) edges.push({ from: f.id, to: to.id, artifact });
      else edges.push({ from: external.find((a) => a.id === artifact)?.from ?? "the builder", to: to.id, artifact });
    }
  // As read: a part's options are one entry, "part: the floor, else one of a | b", since one at most runs.
  const asRead = (ids) => [
    ...new Set(
      ids.map((id) => {
        const part = nodes.find((n) => n.id === id).optionOf;
        // The floor (the platform, a few lines of CSS) comes first; a tool only where it clearly beats it.
        return part
          ? `${part}: the floor, else one of ${ids.filter((x) => nodes.find((n) => n.id === x).optionOf === part).join(" | ")}`
          : id;
      }),
    ),
  ];
  return { nodes, edges, layers: layers.map((l) => ({ ...l, steps: l.steps.map(asRead) })) };
}

/** A look line without its parts marked "not taken": a rejected direction is never an ask. */
const taken = (line) =>
  line
    .split(/[;\n]/)
    .filter((part) => !/\bnot taken\b/i.test(part))
    .join("\n");

/**
 * The tools this brief calls, each with its part, the reason, and whether it is installed. `ask`
 * is the user's own words: every effect they or the brief's look lines name is routed to its
 * tool with its practice. A named picture effect joins the picture tool's row. The brief's
 * Asked line holds the same words, so a later check routes the same asks without --ask.
 */
// What a baseline's findings call for (measure.mjs --before): each need with the words of a
// failing or warning check that show it. Pictures are called by the slots it found.
const BASELINE_NEEDS = {
  forms: /\b(field|form|label|invalid|input|typing|error message)/i,
  motion: /\b(transition|animation|frames dropped|loop|motion)/i,
};

/**
 * Sets the context from an existing product's baseline: it is an existing product, and a
 * need is called by a finding. A need only guessed from the brief's words gives way to the
 * baseline; one the brief's Needs line names stands. Returns one line saying what it read.
 */
export function withBaseline(context, before) {
  if (!before) return null;
  const found = { picture: before.counts.slots > 0 };
  for (const [need, words] of Object.entries(BASELINE_NEEDS)) found[need] = before.findings.some((key) => words.test(key));
  for (const [need, called] of Object.entries(found)) context[need] = context.guessed ? called : context[need] || called;
  context.existing = true;
  const { fail, warn, borrowed, slots } = before.counts;
  const calls = Object.keys(found).filter((need) => found[need]);
  return `Before: ${fail} failing and ${warn} warning check(s), ${borrowed} borrowed part(s), ${slots} picture slot(s) (.pomeranian/before/sheet.md). An existing product, improved in place: the journey first, then what is borrowed. Its findings call: ${calls.join(", ") || "no picture, form or motion tool"}.`;
}

/** The effects named (other than pictures) on the tool that makes each: a row of their own, or the reason on one routed. */
function withAsked(tools, asked, by, has) {
  for (const e of asked.filter((x) => x.kind !== "picture")) {
    const tool = e.skill ?? (e.tool === "floor" ? slug(e.name) : e.tool);
    const why = `${by(e)} ${e.name}: ${e.tool === "floor" ? "the floor" : e.tool}${e.also ? ` (or ${e.also})` : ""}; ${e.practice}; not ${e.not}`;
    const routed = tools.find((t) => t.tool === tool);
    if (routed) routed.why += ` | ${why}`;
    else tools.push({ tool, label: e.tool === "floor" ? e.name : e.tool, part: "asked", why, installed: e.skill ? has(e.skill) : true });
  }
}

/** Every tool a routing reaches: its rows, their options, and what their trees reach. */
export function reachedIds(routing) {
  const ids = new Set();
  for (const row of routing.tools) {
    const trees = [row, ...Object.values(row.optionTrees ?? {})];
    for (const id of [row.tool, ...(row.options ?? []), ...trees.flatMap((x) => x.reaches ?? [])]) ids.add(id);
  }
  return ids;
}

/**
 * The skills this context calls that are not installed here: what the routing would reach
 * with every skill installed and does not reach now. A part with no tool installed would
 * otherwise disappear, and nobody would know there was one to install.
 */
function notInstalled(routing, full) {
  const now = reachedIds(routing);
  return [...reachedIds(full)]
    .filter((id) => !now.has(id))
    .map(registryTool)
    .filter((t) => t?.kind === "skill")
    .map((t) => ({ tool: t.id, part: t.part, install: t.install, why: t.practice.split(/(?<=\.)\s/)[0] }));
}

export function route(text, dirs = toolDirs(), words = "", before = null, everything = false) {
  const context = contextOf(text);
  const baseline = withBaseline(context, before);
  const f = readBrief(text);
  const ask = [words, f.asked].filter(Boolean).join("\n");
  const asked = namedEffects([ask, ...LOOK_LINES.map((k) => taken(f[k] ?? ""))].join("\n"));
  // The person's own words are credited to them; the rest came from the brief's look lines.
  const theirs = new Set(namedEffects(ask).map((e) => e.name));
  const by = (e) => (theirs.has(e.name) ? "asked for" : "the brief names");
  const pictures = asked.filter((e) => e.kind === "picture");
  if (pictures.length) context.picture = true;
  const has = everything ? () => true : (folder) => installedSkill(folder, dirs);
  context.newPublic = context.surface === "public page" && !context.existing;
  // A public page or a visited app is opened on a phone browser.
  context.phone = context.surface === "public page" || context.surface === "visited";
  withMoments(context, f.moments);
  const tools = [];
  for (const row of TABLE) {
    const hit = row.when(context);
    if (!hit) continue;
    let why = hit[1];
    if (row.tool === "picture" && pictures.length)
      why = pictures.map((e) => `${by(e)} ${e.name}: ${e.tool}${e.also ? ` (or ${e.also})` : ""}; ${e.practice}`).join(" | ");
    tools.push({
      tool: row.tool,
      label: row.label,
      part: hit[0],
      why,
      installed: row.anyTool || has(row.tool),
      ...(row.anyTool && { anyTool: true }),
    });
  }
  for (const row of tools) withCard(row, context, has);
  for (const choice of CHOICES) {
    if (!choice.need(context)) continue;
    const opts = options(choice, context, has);
    if (!opts.length) continue;
    const ids = opts.map((t) => t.id);
    const why = `one of: ${opts.map((t) => `${t.id} (${t.practice.split(/(?<=\.)\s/)[0]} Not: ${t.not})`).join(" | ")}; or floor: why a few lines do it (route.mjs --tool <id> for each card)`;
    const row = tools.find((t) => t.part === choice.part);
    // Each option carries its own tree: what comes with it once chosen.
    const optionTrees = Object.fromEntries(opts.map((t) => [t.id, tree(t, context, has)]).filter(([, x]) => Object.keys(x).length));
    if (row)
      Object.assign(row, { options: [...new Set([...(row.options ?? []), ...ids])], cards: opts, optionTrees, why: `${row.why} | ${why}` });
    else
      tools.push({
        tool: choice.part,
        label: choice.part,
        part: choice.part,
        why,
        installed: true,
        anyTool: true,
        options: ids,
        cards: opts,
        optionTrees,
      });
  }
  // A tool with ways of its own (improve-animations) gets the ones this context calls, as Impeccable does.
  const own = ownRows(tools, context, has);
  for (const row of own) withCard(row, context, has);
  tools.push(...own);
  withAsked(tools, asked, by, has);
  const principles = principlesOf(tools, context);
  const routing = {
    context,
    read: readingList(context, asked.length > 0),
    readLater: readLater(context, asked.length > 0),
    clashes: clashesOf(tools),
    principles,
    graph: graph(tools),
    surface: context.surface,
    showcase: context.showcase,
    job: context.job,
    guessed: context.guessed && !before,
    baseline,
    asked: asked.filter((e) => theirs.has(e.name)).map((e) => e.name),
    // What the brief's Asked line records: what result-check, reading the brief alone, holds the run to.
    askedInBrief: namedEffects(f.asked ?? "").map((e) => e.name),
    briefed: asked.filter((e) => !theirs.has(e.name)).map((e) => e.name),
    tools,
  };
  routing.notInstalled = everything ? [] : notInstalled(routing, route(text, dirs, words, before, true));
  return routing;
}

/**
 * What does not work together among the tools a routing may use: each clash once, read from
 * either side's card. A part's options count, since any one of them may be the one chosen.
 */
export function clashesOf(tools) {
  const used = new Set(tools.flatMap((t) => [t.tool, ...(t.options ?? [])]));
  return REGISTRY.filter((t) => used.has(t.id)).flatMap((t) =>
    (t.clashes ?? []).filter((c) => used.has(c.tool)).map((c) => ({ a: t.id, b: c.tool, why: c.why })),
  );
}

/** The references read as a part comes up, each with the part that calls for it: read then, they are not carried through every turn before. */
function readLater(c, effects) {
  return [
    [c.delight, "delight.md", "the delight moment and motion"],
    [c.picture, "visuals.md", "the picture"],
    [effects, "effects-and-trends.md", "a named effect"],
    [c.ai, "ai-ux.md", "the model's part"],
    [c.forms || c.widget, "forms-and-tables.md", "a form, a dialog or a table"],
    [true, "tools.md", "a tool's card leaves a question"],
  ]
    .filter(([on]) => on)
    .map(([, file, when]) => ({ file, when }));
}

/** The references SKILL.md's path sends this context to. */
function readingList(c, effects) {
  return [
    "customer.md",
    "screens.md",
    "look.md",
    "tools.md",
    [c.delight, "delight.md"],
    [c.surface === "public page", "web-pages.md"],
    [c.reference, "from-a-reference.md"],
    [c.picture, "visuals.md"],
    [effects, "effects-and-trends.md"],
    [c.ai, "ai-ux.md"],
    [c.forms || c.widget, "forms-and-tables.md"],
  ]
    .filter((r) => typeof r === "string" || r[0])
    .map((r) => (typeof r === "string" ? r : r[1]));
}

/** A ledger entry's name read as the table's: the folder name, the tools.md name or a name the tool had before, any case. */
export const sameTool = (name, row) =>
  [row.tool, row.label].map(norm).includes(norm(name)) ||
  (registryTool(name)?.id === registryTool(row.tool)?.id && Boolean(registryTool(name)));

/** A ledger entry meets a routed row by its name, or, for a row any tool meets, by its part. */
export const meets = (entry, row) =>
  row.anyTool
    ? entry.part === row.part || sameTool(entry.tool, row) || Boolean(row.options?.includes(registryTool(entry.tool)?.id))
    : sameTool(entry.tool, row);
