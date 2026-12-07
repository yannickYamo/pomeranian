// Which design tools a filled brief calls, and why: the routing route.mjs prints and
// result-check.mjs holds a run's tool ledger to. The table mirrors references/tools.md; a
// unit test keeps every name in it present there.

import { existsSync, readdirSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * The brief's "- **Label:** value" lines, keyed by lower-case label, placeholders (<…>)
 * dropped. A label without bold or without a list marker ("- Job: …", "Register: …") reads
 * the same, so a brief filled loosely still routes.
 */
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
};

// The words a brief without a Needs line is read for: a guess from its vocabulary.
const GUESS = {
  existing: /\b(existing|redesign\w*)\b/i,
  motion: /\b(motion|animat\w*|transitions?|scroll\w*|stagger\w*|entrances?)\b/i,
  gestures: /\b(drag\w*|swipe\w*|sheets?|drawers?|fling\w*)\b/i,
  forms: /\b(forms?|fields?|inputs?|sign[- ]?ups?|checkouts?|entry|entries)\b/i,
  chart: /\b(charts?|graphs?|trends?|sparklines?|plots?)\b/i,
  widget: /\b(tables?|combobox\w*|dialogs?|menus?|modals?)\b/i,
  ai: /\b(LLM|language model|chat\w*|assistant|copilot|prompts?|streamed|streaming)\b/i,
  cinematic: /\b(cinematic|scroll(?:ytelling| story| scenes?)|parallax)\b/i,
  demo: /\b(demo|product (?:shot|tour|is the picture))\b/i,
};

/**
 * What the brief says the work is and needs: the surface from Register, the job from Job,
 * the delight moment, and the needs from the Needs line. Without a filled Needs line the
 * needs are guessed from the brief's words, and `guessed` says so.
 */
export function contextOf(text) {
  const f = readBrief(text);
  const register = (f.register ?? "").toLowerCase();
  const surface = /public page/.test(register) ? "public page" : /visited/.test(register) ? "visited" : register ? "app screen" : "unknown";
  const delight = f["delight moment"] ?? "";
  const needs = (f.needs ?? "").toLowerCase();
  const context = { surface, job: (f.job ?? "").split(/[:;]/)[0].trim() || "unknown", delight, guessed: !needs };
  if (needs) {
    for (const [signal, re] of Object.entries(NEEDS)) context[signal] = re.test(needs);
    return context;
  }
  const all = Object.values(f).join(" ");
  for (const [signal, re] of Object.entries(GUESS)) context[signal] = re.test(all);
  context.ai ||= /\bAI\b/.test(all);
  context.picture = Boolean(f.world) || Boolean(f.visuals && !/^none\b/i.test(f.visuals));
  context.motion ||= Boolean(delight);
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
        ? ["critique", "every build: detect and critique; Taste's direction binds on a new public page"]
        : [
            "directions",
            `${c.existing ? "an existing product or site" : `an ${c.surface === "visited" ? "app visited" : "app screen"}`}: builds code-first from its direction contract, then detect and polish`,
          ],
  },
  {
    tool: "design-taste-frontend",
    label: "Taste",
    when: (c) =>
      c.surface !== "public page"
        ? null
        : c.existing
          ? ["critique", "a public page: its consistency and copy checks"]
          : ["directions", "a new public page: draw.mjs deals the direction, then inspect.mjs"],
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
              : "the main picture made by a picture tool, never hand-drawn strokes; judged on a screenshot",
          ]
        : null,
  },
  {
    tool: "transitions-dev",
    label: "transitions-dev",
    when: (c) =>
      c.ai ? ["motion", "thinking and streaming states around a model"] : c.motion ? ["motion", "component and view transitions"] : null,
  },
  {
    tool: "animate",
    label: "animate",
    when: (c) => (c.motion ? ["motion", c.delight ? `the delight moment: ${short(c.delight)}` : "the brief names motion"] : null),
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
        : c.picture
          ? ["motion", "the world's picture and the first screen enter as one"]
          : null,
  },
  { tool: "gestures", label: "gestures", when: (c) => (c.gestures ? ["motion", "a drag, swipe or sheet"] : null) },
  {
    tool: "epic-design",
    label: "epic-design",
    when: (c) => (c.surface === "public page" && c.cinematic ? ["signature", "a cinematic scroll page"] : null),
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
  { tool: "break-ui", label: "break-ui", when: (c) => (c.forms ? ["hostile content", "user-entered content: worst-case data"] : null) },
  {
    tool: "make-interfaces-feel-better",
    label: "make-interfaces-feel-better",
    when: () => ["polish", "every finish: alignment, radii, wrapping, hit areas"],
  },
  {
    tool: "emil-design-eng",
    label: "emil-design-eng",
    when: () => ["polish", "every finish, after make-interfaces-feel-better: interaction details"],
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
  return [
    path.join(home, ".claude", "skills"),
    path.join(home, ".codex", "skills"),
    ...pluginSkillDirs(path.join(home, ".claude", "plugins")),
  ];
}

const isFile = (at) => {
  try {
    return statSync(at).isFile();
  } catch {
    return false;
  }
};

/** The tools this brief calls, each with its part, the reason, and whether it is installed. */
export function route(text, dirs = toolDirs()) {
  const context = contextOf(text);
  const tools = [];
  for (const row of TABLE) {
    const hit = row.when(context);
    if (!hit) continue;
    const installed = row.anyTool || dirs.some((dir) => existsSync(dir) && isFile(path.join(dir, row.tool, "SKILL.md")));
    tools.push({ tool: row.tool, label: row.label, part: hit[0], why: hit[1], installed, ...(row.anyTool && { anyTool: true }) });
  }
  return { surface: context.surface, job: context.job, guessed: context.guessed, tools };
}

/** A ledger entry's name read as the table's: the folder name or the tools.md name, any case. */
export const sameTool = (name, row) => {
  const n = String(name).replace(/`/g, "").trim().toLowerCase();
  return n === row.tool || n === row.label.toLowerCase();
};

/** A ledger entry meets a routed row by its name, or, for a row any tool meets, by its part. */
export const meets = (entry, row) => (row.anyTool ? entry.part === row.part || sameTool(entry.tool, row) : sameTool(entry.tool, row));
