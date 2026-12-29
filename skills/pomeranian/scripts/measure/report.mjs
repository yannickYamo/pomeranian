// The report: findings kept per state as { fail, warn, info } buckets, counted, and
// printed as FAIL, WARN, INFO and PASS lines (state by state with --long, JSON with --json), or written as a short
// Markdown summary for a build's own page (--summary).

import { VERSION } from "../version.mjs";

/** Adds `item` under `key` in a bucket of findings. */
export const push = (bucket, key, item) => {
  (bucket[key] ||= []).push(item);
};

/** The first line of an error's message, for a one-line finding. */
export const firstLine = (error) => String(error?.message ?? error).split("\n")[0];

/** Counts the failing and warning keys of every state into the report. */
export function tally(report) {
  for (const { states } of report.widths) {
    for (const result of Object.values(states)) {
      report.fail += Object.keys(result.fail).length;
      report.warn += Object.keys(result.warn).length;
    }
  }
}

function printState(width, state, result, maxShown) {
  console.log(`\n== ${width} px${state === "as loaded" ? "" : ` · ${state}`} ==`);
  for (const level of ["fail", "warn", "info"]) {
    for (const [key, items] of Object.entries(result[level])) {
      const head = `${level.toUpperCase().padEnd(4)} ${key}`;
      if (level === "info") {
        console.log(`${head}: ${items.join(", ")}`);
        continue;
      }
      console.log(`${head} (${items.length})`);
      for (const item of items.slice(0, maxShown)) console.log(`       - ${item}`);
      if (items.length > maxShown) console.log(`       ... ${items.length - maxShown} more (--max to see them)`);
    }
  }
  if (!Object.keys(result.fail).length) console.log("PASS no measurable law broken here");
}

// The last lines of a printed report: what was not walked, the totals, what is never measured.
function closing(report) {
  const untried = Math.max(0, ...report.widths.map(({ states }) => states["as loaded"].untried || 0));
  if (!report.stepped && untried) {
    console.log(`\nOnly the page as loaded was measured. ${untried} button(s) open states that were not: add --steps to walk them.`);
  }
  const unseen = report.stepped ? "wrong destinations, copy" : "states behind a press, wrong destinations, copy";
  // The totals count a check once for each width and state it fails in; a baseline counts it once.
  const distinct = (level) =>
    new Set(report.widths.flatMap(({ states }) => Object.values(states).flatMap((result) => Object.keys(result[level])))).size;
  const once = distinct("fail") < report.fail || distinct("warn") < report.warn;
  const each = once ? ` (counted at each width and state: ${distinct("fail")} and ${distinct("warn")} distinct)` : "";
  console.log(
    `\n${report.fail} failing check(s), ${report.warn} warning(s)${each}. Not measured here: ${unseen}, the outcome vocabulary, taste. See optional/verify.md.`,
  );
}

export function print(report, maxShown) {
  console.log(`pomeranian ${VERSION} measure: ${report.url}`);
  for (const { width, states } of report.widths) {
    for (const [state, result] of Object.entries(states)) printState(width, state, result, maxShown);
  }
  closing(report);
}

// Where one finding shows: its widths, and its states by name when they are few.
function whereOf(places) {
  const states = [...new Set(places.map(({ state }) => state))];
  const widths = [...new Set(places.map(({ width }) => width))].join(", ");
  return `${widths} px: ${states.length > 2 ? `${states.length} states, first "${states[0]}"` : states.map((s) => `"${s}"`).join(", ")}`;
}

/**
 * The report as a packet (the default; --long prints state by state): each finding once, with where it
 * shows, so a fault in twelve states is read and fixed once. Counts and passes are left out.
 */
export function packet(report, maxShown) {
  const found = { fail: new Map(), warn: new Map() };
  let states = 0;
  for (const { width, states: all } of report.widths)
    for (const [state, result] of Object.entries(all)) {
      states++;
      for (const level of ["fail", "warn"])
        for (const [key, items] of Object.entries(result[level]))
          for (const item of items) {
            const byItem = found[level].get(key) ?? found[level].set(key, new Map()).get(key);
            (byItem.get(item) ?? byItem.set(item, []).get(item)).push({ width, state });
          }
    }
  const left = report.passed?.length ? `; ${report.passed.join(", ")} px passed last time and was not run` : "";
  console.log(
    `pomeranian ${VERSION} measure: ${report.url} (${states} states at ${report.widths.map(({ width }) => width).join(", ")} px${left})`,
  );
  for (const level of ["fail", "warn"])
    for (const [key, byItem] of found[level]) {
      console.log(`${level.toUpperCase()} ${key} (${byItem.size})`);
      for (const [item, places] of [...byItem].slice(0, maxShown)) console.log(`       - ${item} [${whereOf(places)}]`);
      if (byItem.size > maxShown) console.log(`       ... ${byItem.size - maxShown} more (--max to see them)`);
    }
  closing(report);
}

/** The report as Markdown: the totals, then one row per failing check. */
export function summary(report) {
  const cell = (text) =>
    String(text)
      .replace(/[&<>`]/g, (c) => `&#${c.charCodeAt(0)};`)
      .replace(/\|/g, "\\|")
      .replace(/\s+/g, " ")
      .slice(0, 160);
  const rows = report.widths.flatMap(({ width, states }) =>
    Object.entries(states).flatMap(([state, result]) =>
      Object.entries(result.fail).map(
        ([key, items]) => `| ${width} | ${cell(state)} | ${cell(key)} | ${items.length} | ${cell(items[0])} |`,
      ),
    ),
  );
  const head = `### Pomeranian measure\n\n${cell(report.url)}: **${report.fail} failing check(s), ${report.warn} warning(s)**\n`;
  if (!rows.length) return `${head}\nNo measurable law is broken at ${report.widths.map(({ width }) => width).join(" and ")} px.\n`;
  return `${head}\n| Width | State | Failing check | Count | First |\n| --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`;
}
