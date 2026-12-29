#!/usr/bin/env node
// pomeranian: how well `route.mjs --find` points at the right piece. For each request in
// assets/find-evals.json, a hit is an accepted piece among the first three answers. Prints each
// miss with what was answered, and the rate.
//
//   node scripts/find-eval.mjs [--online]   --online: only the cases answered without installed tools
// Exit 0, or 1 when the rate is under --min (default 0).
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from "./measure/main.mjs";
import { find, pieces } from "./measure/pieces.mjs";

export const CASES = JSON.parse(
  readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/find-evals.json"), "utf8"),
).cases;

/** True when `hit` is one of the accepted [tool, title word] pairs ("*" matches any). */
export const accepted = (hit, accept) =>
  accept.some(
    ([tool, word]) =>
      (tool === "*" || hit.tool === tool) &&
      (word === "*" || hit.title.toLowerCase().replace(/\s+/g, "").includes(word.replace(/\s+/g, ""))),
  );

/** The score of `find` over `cases`: each case with its first three answers and whether one was accepted. */
export function evaluate(cases = CASES, all = pieces()) {
  const rows = cases.map((c) => {
    const top = find(c.want, all, 3);
    return { want: c.want, hit: top.some((h) => accepted(h, c.accept)), top: top.map((h) => `${h.tool}: ${h.title}`) };
  });
  return { rows, rate: rows.filter((r) => r.hit).length / Math.max(rows.length, 1) };
}

function main(argv) {
  const odd = argv.filter((arg, at) => !["--online", "--min"].includes(arg) && argv[at - 1] !== "--min");
  if (odd.length) {
    const help = odd.some((arg) => arg === "--help" || arg === "-h");
    console[help ? "log" : "error"](
      `${help ? "" : `find-eval: not understood: ${odd.join(" ")}. `}usage: node find-eval.mjs [--online] [--min <rate, 0 to 1>]`,
    );
    return help ? 0 : 2;
  }
  const online = argv.includes("--online");
  const min = Number(argv[argv.indexOf("--min") + 1]) || 0;
  const { rows, rate } = evaluate(online ? CASES.filter((c) => c.online) : CASES);
  for (const row of rows.filter((r) => !r.hit)) console.log(`MISS ${row.want}\n     ${row.top.join("\n     ")}`);
  console.log(
    `${rows.filter((r) => r.hit).length}/${rows.length} requests have an accepted piece in the first three (${Math.round(rate * 100)}%)`,
  );
  return rate >= min ? 0 : 1;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
