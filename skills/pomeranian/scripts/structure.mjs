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
//    guidance stays short enough to read whole.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// A copy of the repository can be checked instead (the selftest plants faults in one).
const repo = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(here, "../..");
const skill = path.join(repo, "skills", "pomeranian");
const findings = [];

const markdown = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((name) => name.endsWith(".md"))
        .map((name) => path.join(dir, name))
    : [];
const skills = readdirSync(path.join(repo, "skills"))
  .map((name) => path.join(repo, "skills", name, "SKILL.md"))
  .filter((file) => existsSync(file));
const references = markdown(path.join(skill, "references"));
const guidance = [...skills, ...references, path.join(skill, "assets", "BRIEF.md")];
const checked = [...guidance, ...markdown(path.join(skill, "optional")), ...markdown(path.join(repo, "agents"))];
const rel = (file) => path.relative(repo, file);
const words = (text) => text.split(/\s+/).filter(Boolean).length;

// 1. Links
for (const file of checked) {
  // A path on a line that names another tool (Taste's scripts/inspect.mjs) is that tool's.
  const text = readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => !/\b(taste|impeccable|design-taste-frontend|scroll-craft)\b/i.test(line))
    .join("\n");
  for (const [target] of text.matchAll(/\b(?:references|assets|scripts|optional)\/[\w./-]+\.(?:md|mjs|json|css|sh|html)\b/g)) {
    const candidates = [path.join(skill, target), path.join(path.dirname(file), target), path.join(repo, target)];
    if (!candidates.some((candidate) => existsSync(candidate) && statSync(candidate).isFile()))
      findings.push(`${rel(file)} names ${target}, which does not exist`);
  }
}

// 1b. A citation "file.md section N" (or §N) names a section that file has ("## N.").
const headings = new Map();
for (const file of [...references, ...markdown(path.join(skill, "optional"))])
  headings.set(path.basename(file), new Set([...readFileSync(file, "utf8").matchAll(/^## (\d+)[a-z]?\./gm)].map((m) => m[1])));
for (const file of checked) {
  const text = readFileSync(file, "utf8").replace(/\s+/g, " ");
  for (const [, name, list] of text.matchAll(/([\w-]+\.md)`? (?:section|sections|§) ?(\d+(?:(?:, | and | to |-)\d+)*)/g)) {
    if (!headings.has(name)) continue;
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
for (const file of [...guidance, ...markdown(path.join(skill, "optional"))]) {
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

for (const finding of findings) console.log(`FAIL ${finding}`);
console.log(`structure: ${checked.length} files read, ${findings.length} finding(s)`);
process.exitCode = findings.length ? 1 : 0;
