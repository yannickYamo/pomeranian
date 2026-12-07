// Which design tools a filled brief calls, and why: the routing route.mjs prints and
// result-check.mjs holds a run's tool ledger to. The table mirrors references/tools.md; a
// unit test keeps every name in it present there.

import { existsSync, readdirSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** The brief's "- **Label:** value" lines, keyed by lower-case label, placeholders (<…>) dropped. */
export function readBrief(text) {
  const fields = {};
  let key = null;
  for (const line of String(text).split("\n")) {
    const field = /^\s*[-*]\s+\*\*([^*:]+):\*\*\s*(.*)$/.exec(line);
    if (field) {
      key = field[1].trim().toLowerCase();
      fields[key] = field[2];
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

/** What the brief says the work is and needs. */
export function contextOf(text) {
  const f = readBrief(text);
  const all = Object.values(f).join(" ");
  const register = (f.register ?? "").toLowerCase();
  const surface = /public page/.test(register) ? "public page" : /visited/.test(register) ? "visited" : register ? "app screen" : "unknown";
  const has = (re) => re.test(all);
  return {
    surface,
    job: (f.job ?? "").split(/[:;]/)[0].trim() || "unknown",
    existing: has(/\b(existing|redesign\w*)\b/i),
    picture: Boolean(f.world) || Boolean(f.visuals && !/^none\b/i.test(f.visuals)),
    delight: f["delight moment"] ?? "",
    motion: Boolean(f["delight moment"]) || has(/\b(motion|animat\w*|transitions?|scroll\w*|stagger\w*|entrances?)\b/i),
    gestures: has(/\b(drag\w*|swipe\w*|sheets?|drawers?|fling\w*)\b/i),
    forms: has(/\b(forms?|fields?|inputs?|sign[- ]?ups?|checkouts?|entry|entries)\b/i),
    chart: has(/\b(charts?|graphs?|trends?|sparklines?|plots?)\b/i),
    widget: has(/\b(tables?|combobox\w*|dialogs?|menus?|modals?)\b/i),
    ai: /\bAI\b/.test(all) || has(/\b(LLM|language model|chat\w*|assistant|copilot|prompts?|streamed|streaming)\b/i),
    cinematic: has(/\b(cinematic|scroll(?:ytelling| story| scenes?)|parallax)\b/i),
    demo: has(/\b(demo|product (?:shot|tour|is the picture))\b/i),
  };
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
          : ["directions", "a new public page: start.mjs deal, then gate.mjs"],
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
    when: (c) =>
      c.delight ? ["motion", `the delight moment: ${short(c.delight)}`] : c.motion ? ["motion", "the brief names motion"] : null,
  },
  {
    tool: "choreograph",
    label: "choreograph",
    when: (c) => (c.picture ? ["motion", "the world's picture and the first screen enter as one"] : null),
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
    const installed = dirs.some((dir) => existsSync(dir) && isFile(path.join(dir, row.tool, "SKILL.md")));
    tools.push({ tool: row.tool, label: row.label, part: hit[0], why: hit[1], installed });
  }
  return { surface: context.surface, job: context.job, tools };
}

/** A ledger entry's name read as the table's: the folder name or the tools.md name, any case. */
export const sameTool = (name, row) => {
  const n = String(name).replace(/`/g, "").trim().toLowerCase();
  return n === row.tool || n === row.label.toLowerCase();
};
