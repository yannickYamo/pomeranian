// One version across the parts: a part left on another version, or a project whose run
// began on a newer one, is named; an install made by install.mjs is whole.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { install } from "../install.mjs";
import { mixed, newer, pin, stampOf, VERSION, versionProblems } from "../version.mjs";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const temp = () => mkdtempSync(path.join(os.tmpdir(), "pomeranian-version-"));

test("a part's version is read from its frontmatter only", () => {
  assert.equal(stampOf('---\nname: a\nmetadata:\n  version: "3.4.0"\n---\nversion: 9.9.9\n'), "3.4.0");
  assert.equal(stampOf("---\nname: a\nversion: 3.0.2\n---\n"), "3.0.2");
  assert.equal(stampOf("---\nname: a\n---\nversion: 3.0.2\n"), null);
  assert.equal(newer("3.10.0", "3.9.9"), true);
  assert.equal(newer("3.4.0", "3.4.0"), false);
});

test("every part of this repository is on the scripts' version", () => {
  assert.deepEqual(mixed(), []);
  assert.equal(JSON.parse(readFileSync(path.join(repo, ".claude-plugin", "plugin.json"), "utf8")).version, VERSION);
});

test("an install from the clone is whole; an agent replaced by an older one is named", () => {
  const to = temp();
  const written = install(to, repo);
  assert.equal(written.length, 8);
  const skill = path.join(to, "skills", "pomeranian");
  assert.deepEqual(mixed(skill), []);
  // Another installer puts back an agent from before versions were carried, and an older review skill.
  writeFileSync(path.join(to, "agents", "pomeranian-judge.md"), "---\nname: pomeranian-judge\ndescription: old\n---\n");
  writeFileSync(
    path.join(to, "skills", "pomeranian-review", "SKILL.md"),
    '---\nname: pomeranian-review\nmetadata:\n  version: "3.0.2"\n---\n',
  );
  const problems = versionProblems(temp(), skill);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /the pomeranian-review skill is 3\.0\.2/);
  assert.match(problems[1], /the pomeranian-judge agent is older \(it carries no version\)/);
  // Installing again puts it right, and keeps the installed dependencies.
  mkdirSync(path.join(skill, "node_modules", "kept"), { recursive: true });
  writeFileSync(path.join(skill, "left-by-an-old-version.mjs"), "");
  install(to, repo);
  assert.deepEqual(versionProblems(temp(), skill), []);
  assert.throws(() => readFileSync(path.join(skill, "left-by-an-old-version.mjs")));
  assert.ok(readFileSync(path.join(skill, "package.json")));
  assert.doesNotThrow(() => cpSync(path.join(skill, "node_modules", "kept"), path.join(temp(), "kept"), { recursive: true }));
});

test("a skill installed alone has nothing to disagree with", () => {
  const to = temp();
  cpSync(path.join(repo, "skills", "pomeranian", "SKILL.md"), path.join(to, "SKILL.md"));
  assert.deepEqual(mixed(to), []);
});

test("a project whose run began on a newer version says the install was replaced", () => {
  const project = temp();
  pin(project, "9.0.0");
  assert.match(versionProblems(project)[0], /began on 9\.0\.0 and the scripts now running are/);
  // An older pin is moved up, never down.
  pin(project, "9.1.0");
  pin(project, "3.0.0");
  assert.equal(readFileSync(path.join(project, ".pomeranian", "version"), "utf8").trim(), "9.1.0");
});
