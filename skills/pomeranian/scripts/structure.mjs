#!/usr/bin/env node
// pomeranian: the repository keeps its shape. Run from anywhere; exits 1 on any finding.
//
//   node structure.mjs [repositoryDir]
//
// 1. Every path a skill, reference, brief or agent names (references/…, assets/…,
//    scripts/…, optional/…) exists, except on a line naming another tool, whose paths are its own;
//    and every "file.md section N" it cites is a section that file has. The main path names
//    an optional file only as optional/<name>.
//    No guidance file cites a person by name.
// 2. One home per rule: no sentence of 12 or more words appears in two files.
// 3. Size: a SKILL.md body stays under 1,200 words, a reference under 3,200, so the
//    guidance stays short enough to read whole; and the whole guide stays under its
//    frozen total, so a new rule replaces an old one.
// 4. Frontmatter: every skill and agent opens with a name and a description that a strict
//    YAML reader takes, so no loader drops the file. A value holding ": " is quoted. Each
//    carries the version of the scripts, so an install with parts of two versions is seen.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stampOf, VERSION } from "./version.mjs";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// A copy of the repository can be checked instead (the selftest plants faults in one).
if (process.argv[2]?.startsWith("-") || (process.argv[2] && !existsSync(process.argv[2]))) {
  const help = ["--help", "-h"].includes(process.argv[2]);
  console[help ? "log" : "error"](
    `${help ? "" : `structure: ${process.argv[2]} is not a folder. `}usage: node structure.mjs [<repo or skill folder>]   (POMERANIAN_WORDS=1 prints the guide's word count)`,
  );
  process.exit(help ? 0 : 2);
}
const repo = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(here, "../..");
// The skill folder installed on its own (copied into an agent's skills folder) has no
// repository around it: then only this skill is read, never the folders beside it.
const whole = Boolean(process.argv[2]) || existsSync(path.join(repo, ".claude-plugin", "plugin.json"));
const skill = whole ? path.join(repo, "skills", "pomeranian") : here;
const skillDirs = whole ? readdirSync(path.join(repo, "skills")).map((name) => path.join(repo, "skills", name)) : [here];
const findings = [];

const markdown = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((name) => name.endsWith(".md"))
        .map((name) => path.join(dir, name))
    : [];
const skills = skillDirs.map((dir) => path.join(dir, "SKILL.md")).filter((file) => existsSync(file));
const references = markdown(path.join(skill, "references"));
// Every skill's own references: read for links, citations and people, like the main ones.
const otherReferences = skillDirs.filter((dir) => dir !== skill).flatMap((dir) => markdown(path.join(dir, "references")));
const agents = whole ? markdown(path.join(repo, "agents")) : [];
const guidance = [...skills, ...references, path.join(skill, "assets", "BRIEF.md")];
const optional = markdown(path.join(skill, "optional"));
const checked = [...guidance, ...otherReferences, ...optional, ...agents];
// Other tools' own files, named in the guidance: these exact paths and names are theirs.
const theirPaths = new Set([
  "references/tells.md",
  "references/critique.md",
  "scripts/inspect.mjs",
  "scripts/lint.mjs",
  "scripts/draw.mjs",
  "scripts/assets.mjs",
  "scripts/look.mjs",
  "scripts/style.mjs",
  "scripts/impeccable",
]);
const theirFolders = new Set(["design-taste-frontend", "<design-taste-frontend>", "impeccable", "<impeccable>"]);
const theirFiles = new Set(["critique.md", "tells.md", "craft-floor.md", "app-screens.md"]);
const rel = (file) => path.relative(repo, file);
const words = (text) => text.split(/\s+/).filter(Boolean).length;

// 1. Links
for (const file of checked) {
  // Another tool's path is skipped only when it is one of theirs by name, or sits under
  // that tool's folder (design-taste-frontend/references/…); anything else must exist.
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(/\b(?:references|assets|scripts|optional)\/[\w./-]+\.(?:md|mjs|json|css|sh|html)\b/g)) {
    const [target] = match;
    const before = text.slice(Math.max(0, match.index - 40), match.index);
    const under = before.match(/([\w<>-]+)\/$/)?.[1] ?? "";
    if (theirPaths.has(target) || theirFolders.has(under)) continue;
    const candidates = [path.join(skill, target), path.join(path.dirname(file), target), path.join(repo, target)];
    if (!candidates.some((candidate) => existsSync(candidate) && statSync(candidate).isFile()))
      findings.push(`${rel(file)} names ${target}, which does not exist`);
  }
}

// 1b. A citation "file.md section N" (or §N) names a section that file has ("## N.").
const headings = new Map();
for (const file of [...references, ...otherReferences, ...optional])
  headings.set(path.basename(file), new Set([...readFileSync(file, "utf8").matchAll(/^## (\d+)[a-z]?\./gm)].map((m) => m[1])));
for (const file of checked) {
  const text = readFileSync(file, "utf8").replace(/\s+/g, " ");
  for (const [, name, list] of text.matchAll(/([\w-]+\.md)`? (?:section|sections|§) ?(\d+(?:(?:, | and | to |-)\d+)*)/g)) {
    if (theirFiles.has(name)) continue;
    if (!headings.has(name)) {
      findings.push(`${rel(file)} cites a section of ${name}, a file with no numbered sections here`);
      continue;
    }
    for (const n of list.match(/\d+/g))
      if (!headings.get(name).has(n)) findings.push(`${rel(file)} cites ${name} section ${n}, which it does not have`);
  }
}

// 1c. The main path stands alone: a guidance file names an optional file only as
//     optional/<name>, so a reader knows it can be skipped.
const optionalOnly = new Set(
  markdown(path.join(skill, "optional"))
    .map((file) => path.basename(file))
    .filter((name) => !existsSync(path.join(skill, "references", name))),
);
for (const file of guidance) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(/(\S*?)([\w-]+\.md)\b/g))
    if (optionalOnly.has(match[2]) && !match[1].endsWith("optional/"))
      findings.push(`${rel(file)} names ${match[2]} bare; the main path cites it as optional/${match[2]}, or not at all`);
}

// 1d. No people: guidance cites practice by what it says, never by who said it. A bracketed
//     source is a company or a published guide (the list below), never a person's name.
const sources = new Set(["Vercel", "Apple HIG", "Refactoring UI", "Twilio", "WCAG"]);
for (const file of [...guidance, ...otherReferences, ...optional]) {
  const text = readFileSync(file, "utf8").replace(/\s+/g, " ");
  for (const [, inside] of text.matchAll(/\[([A-Z][^[\]]*?)\](?!\()/g))
    for (const name of inside
      .split(":")[0]
      .split(/[,;]/)
      .map((part) => part.trim()))
      if (/^[A-Z][\w'’-]+( [A-Z][\w'’-]+)*$/.test(name) && !sources.has(name))
        findings.push(`${rel(file)} cites a person, [${name}]; cite what the practice says`);
}

// 2. One home per rule
const sentences = new Map();
for (const file of guidance) {
  const text = readFileSync(file, "utf8")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_`>#|]/g, " ");
  for (const raw of text.split(/(?<=[.!?:;])\s+|\n\s*\n/)) {
    const sentence = raw.replace(/\s+/g, " ").trim().toLowerCase();
    if (words(sentence) < 12) continue;
    if (!sentences.has(sentence)) sentences.set(sentence, new Set());
    sentences.get(sentence).add(rel(file));
  }
}
for (const [sentence, files] of sentences)
  if (files.size > 1) findings.push(`said in ${[...files].join(" and ")}: "${sentence.slice(0, 90)}…"`);

// 3. Size
for (const file of skills) {
  const body = readFileSync(file, "utf8").replace(/^---[\s\S]*?\n---\n/, "");
  if (words(body) > 1200) findings.push(`${rel(file)} body is ${words(body)} words; keep it under 1,200`);
}
for (const file of references) {
  const count = words(readFileSync(file, "utf8"));
  if (count > 3200) findings.push(`${rel(file)} is ${count} words; keep a reference under 3,200`);
}
// The whole guide is frozen at its size: a new rule replaces an old one, never adds to it.
const TOTAL = 25000;
const total = [...skills, ...references].reduce((sum, file) => sum + words(readFileSync(file, "utf8")), 0);
if (total > TOTAL)
  findings.push(`the guide is ${total} words; it is frozen under ${TOTAL.toLocaleString("en")}, so cut a rule for each one added`);
if (process.env.POMERANIAN_WORDS) console.log(`guide: ${total} words`);

// 4. Frontmatter
// A plain value a strict reader stops at or misreads: a ": " inside it, a trailing ":", a
// " #" (a comment from there on), or a first character YAML keeps for itself.
const quoted = (value) => /^"(?:[^"\\]|\\.)*"$/.test(value) || /^'(?:[^']|'')*'$/.test(value);
const unsafe = (value) => /: |:$| #/.test(value) || /^[[\]{}>|*&!%@`#,?'"]|^- /.test(value);
for (const file of [...skills, ...agents]) {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(file, "utf8"))?.[1];
  if (front === undefined) {
    findings.push(`${rel(file)} has no frontmatter`);
    continue;
  }
  const keys = new Set();
  let opened = false;
  for (const line of front.split("\n")) {
    // A value nested one level under a key that opens a map (metadata) is that key's own.
    if (/^ {2}[A-Za-z][\w-]*: +\S/.test(line) && opened) continue;
    // So is a list item under a key that opens a list (an agent's skills).
    if (/^ {2}- +\S/.test(line) && opened) continue;
    const [, key, value = ""] = /^([A-Za-z][\w-]*):(?: +(.*))?$/.exec(line) ?? [];
    opened = Boolean(key) && !value;
    if (!key) findings.push(`${rel(file)} frontmatter has a line that is not "key: value": ${line.slice(0, 40)}`);
    else if (!quoted(value.trim()) && unsafe(value.trim()))
      findings.push(`${rel(file)} frontmatter "${key}" needs quotes: a strict YAML reader stops inside it`);
    if (key) keys.add(key);
  }
  for (const need of ["name", "description"]) if (!keys.has(need)) findings.push(`${rel(file)} frontmatter has no ${need}`);
  // One version across the parts: a part on another is how an install ends up mixed.
  const stamp = stampOf(readFileSync(file, "utf8"));
  if (stamp !== VERSION) findings.push(`${rel(file)} carries version ${stamp ?? "none"}, and the scripts are ${VERSION}`);
}

for (const finding of findings) console.log(`FAIL ${finding}`);
console.log(`structure: ${checked.length} files read, ${findings.length} finding(s)`);
process.exitCode = findings.length ? 1 : 0;
