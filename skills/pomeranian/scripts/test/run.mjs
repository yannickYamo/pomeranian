// Runs the unit tests with a temp folder of their own, removed when they end: the tests make
// many scratch projects, and none is left on the machine.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scratch = mkdtempSync(path.join(os.tmpdir(), "pomeranian-tests-"));
const files = readdirSync(here)
  .filter((name) => name.endsWith(".test.mjs"))
  .map((name) => path.join(here, name));
const ran = spawnSync(process.execPath, ["--test", ...files], {
  stdio: "inherit",
  env: { ...process.env, TMPDIR: scratch, TEMP: scratch, TMP: scratch },
});
rmSync(scratch, { recursive: true, force: true });
process.exitCode = ran.status ?? 1;
