// Where an install goes: an argument that is not understood stops it, since installing replaces what is there.
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { targetOf } from "../install.mjs";

test("an install goes to ~/.claude, or to the folder after --to, and nowhere on an argument it does not understand", () => {
  assert.deepEqual(targetOf([]), { to: path.join(os.homedir(), ".claude") });
  assert.deepEqual(targetOf(["--to", "/tmp/x"]), { to: "/tmp/x" });
  assert.match(targetOf(["--force"]).problem, /^not understood: --force$/);
  assert.match(targetOf(["/tmp/x"]).problem, /^not understood: \/tmp\/x$/);
  assert.match(targetOf(["--to", "/tmp/x", "--dry-run"]).problem, /^not understood: --dry-run$/);
  assert.equal(targetOf(["--to"]).problem, "--to needs a folder");
  assert.match(targetOf(["--to", "/repo"], "/repo").problem, /is this clone itself/);
});
