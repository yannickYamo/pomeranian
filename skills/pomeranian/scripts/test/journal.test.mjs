// The run's own record: one line a step, read back as the run since its last baseline.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { journal, JOURNAL, noted, told } from "../measure/journal.mjs";

const at = (minute) => new Date(Date.UTC(2026, 0, 5, 10, minute));

test("a step is recorded in a project that has a run, and nowhere else", () => {
  const project = mkdtempSync(path.join(os.tmpdir(), "journal-"));
  assert.equal(noted(project, "check", { measured: true, clean: true }), false);
  mkdirSync(path.join(project, ".pomeranian"));
  assert.equal(noted(project, "check", { measured: true, clean: true }, at(1)), true);
  assert.deepEqual(journal(project), [{ at: "2026-01-05T10:01:00.000Z", step: "check", measured: true, clean: true }]);
  // A line that is not a step is passed over: the record is still read.
  writeFileSync(path.join(project, JOURNAL), `${readFileSync(path.join(project, JOURNAL), "utf8")}not json\n{"no":"step"}\n`);
  assert.equal(journal(project).length, 1);
});

test("the run is told since its last baseline, checks in a row said once with the last answer", () => {
  const project = mkdtempSync(path.join(os.tmpdir(), "journal-"));
  mkdirSync(path.join(project, ".pomeranian"));
  noted(project, "check", { measured: true, clean: true }, at(0));
  noted(project, "baseline", { read: true, failing: 3 }, at(2));
  noted(
    project,
    "routed",
    { brief: "decisions.md", surface: "app screen", tools: ["impeccable", "emil-design-eng"], absent: ["gsap-core"] },
    at(5),
  );
  noted(project, "lead", { lead: "impeccable" }, at(6));
  noted(project, "check", { measured: false, why: "no browser" }, at(20));
  noted(project, "check", { measured: true, clean: false }, at(30));
  noted(project, "check", { measured: true, clean: true }, at(38));
  noted(project, "seal", { file: "judge-walk.md" }, at(40));
  noted(project, "unknown step", {}, at(41));
  assert.deepEqual(told(journal(project)), [
    "- 10:02 the page as it was: 3 failing",
    "- 10:05 decisions.md routed: app screen, 2 tools (impeccable, emil-design-eng); 1 more asked for and not installed",
    "- 10:06 the design lead briefed: impeccable",
    "- 10:20 to 10:38 check, 3 times, the last: clean",
    "- 10:40 the reader's answer sealed (judge-walk.md)",
  ]);
  assert.deepEqual(told([]), []);
  // A run that crossed a day says the day.
  noted(project, "done", { measured: true, clean: true }, new Date(Date.UTC(2026, 0, 6, 9, 0)));
  assert.equal(told(journal(project)).at(-1), "- 01-06 09:00 the final measure: clean");
  assert.match(told(journal(project))[0], /^- 01-05 10:02 /);
});
