// The proof of an improvement: one page a person opens, with the product before and after
// under a slider, the measured numbers side by side, what was fixed and what is still open.
// `measure.mjs <url> --after` reads the changed product the way --before read the original
// and writes it from the two reports and their pictures. A screenshot shows half of an
// improvement; the numbers show the half that is the journey.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { counts, gathered } from "./before.mjs";

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ROWS = [
  ["fail", "Failing checks"],
  ["warn", "Warnings"],
  ["borrowed", "Borrowed parts"],
  ["slots", "Places without a picture of its own"],
];

/** The checks of a report that fail or warn, by name. */
const named = (report) => new Set([...gathered(report, "fail"), ...gathered(report, "warn")].map(({ key }) => key));

/** The states of a report in which the check `key` fails or warns. */
const statesWith = (report, key) =>
  report.widths.flatMap(({ states }) =>
    Object.entries(states)
      .filter(([, result]) => key in (result.fail ?? {}) || key in (result.warn ?? {}))
      .map(([state]) => state),
  );

/**
 * What changed between two reports: the counts, and the checks fixed, still open and new. A
 * check found only in states the baseline never read (those behind a press, walked since) is
 * `unread`, not new: nothing says the work brought it.
 */
export function compared(before, after) {
  const [was, now] = [named(before), named(after)];
  const read = new Set(before.widths.flatMap(({ states }) => Object.keys(states)));
  const fresh = [...now].filter((key) => !was.has(key));
  const alike = {
    ...after,
    widths: after.widths.map((width) => ({
      ...width,
      states: Object.fromEntries(Object.entries(width.states).filter(([state]) => read.has(state))),
    })),
  };
  const unread = fresh.filter((key) => statesWith(after, key).every((state) => !read.has(state)));
  return {
    // Beside each count, the same count in the states the baseline read: like compared with like.
    counts: ROWS.map(([key, label]) => ({ label, before: counts(before)[key], after: counts(after)[key], alike: counts(alike)[key] })),
    fixed: [...was].filter((key) => !now.has(key)),
    open: [...now].filter((key) => was.has(key)),
    added: fresh.filter((key) => !unread.includes(key)),
    unread,
  };
}

/** The comparison in a few lines, for the terminal and the hand-over. */
/** Said only when the walk read states the baseline did not: how many of the count are in the states both read. */
const among = (row) => (row.alike !== undefined && row.alike !== row.after ? ` (${row.alike} in the states the baseline read)` : "");

export function comparedText({ counts: rows, fixed, open, added, unread = [] }) {
  return [
    `After: ${rows.map((r) => `${r.label.toLowerCase()} ${r.before} → ${r.after}${among(r)}`).join("; ")}.`,
    `Fixed (${fixed.length}): ${fixed.join(" | ") || "none"}`,
    `Still open (${open.length}): ${open.join(" | ") || "none"}`,
    ...(added.length ? [`New since the baseline (${added.length}), each to fix or to answer for: ${added.join(" | ")}`] : []),
    ...(unread.length
      ? [`In states the baseline did not read (${unread.length}), there before or not is unknown: ${unread.join(" | ")}`]
      : []),
  ].join("\n");
}

const picture = (dir, width) => {
  const file = path.join(dir, `${width}-as-loaded.png`);
  return existsSync(file) ? `data:image/png;base64,${readFileSync(file).toString("base64")}` : null;
};
const list = (title, items) => (items.length ? `<h2>${title}</h2><ul>${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>` : "");

/** The page: self-contained, both themes, the slider a range input so keys and touch move it. */
export function proofPage(title, change, shots) {
  const rows = change.counts
    .map(
      (r) =>
        `<tr><th scope="row">${r.label}</th><td>${r.before}</td><td class="${r.after < r.before ? "better" : ""}">${r.after}${among(r)}</td></tr>`,
    )
    .join("");
  const slider = shots.before && shots.after;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}: before and after</title>
<style>
:root { color-scheme: light dark; --ground: light-dark(#f6f5f2, #161513); --ink: light-dark(#1b1a17, #eeece6); --quiet: light-dark(#66635b, #a5a196); --line: light-dark(#dcd9d1, #34322d); --good: light-dark(#17663a, #7fd3a0); }
body { margin: 0; background: var(--ground); color: var(--ink); font: 16px/24px ui-sans-serif, system-ui, sans-serif; }
main { max-width: 1120px; margin: 0 auto; padding: 32px 16px 64px; display: grid; gap: 32px; }
h1 { font-size: 28px; line-height: 32px; margin: 0; text-wrap: balance; } h2 { font-size: 16px; margin: 0 0 8px; }
p { margin: 8px 0 0; color: var(--quiet); }
.pair { position: relative; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
.pair img { display: block; width: 100%; height: auto; } .pair .after { position: absolute; inset: 0; clip-path: inset(0 0 0 var(--cut, 50%)); }
.pair .edge { position: absolute; top: 0; bottom: 0; left: var(--cut, 50%); width: 2px; margin-left: -1px; background: var(--ink); pointer-events: none; }
.pair input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ew-resize; touch-action: pan-y; }
.pair:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
.tag { position: absolute; top: 12px; padding: 4px 8px; border-radius: 6px; background: var(--ground); font-size: 12px; line-height: 16px; pointer-events: none; } .tag.b { left: 12px; } .tag.a { right: 12px; }
table { border-collapse: collapse; width: 100%; max-width: 560px; font-variant-numeric: tabular-nums; }
th, td { text-align: left; padding: 8px 16px 8px 0; border-bottom: 1px solid var(--line); font-weight: 400; } thead th { color: var(--quiet); font-size: 12px; }
td.better { color: var(--good); font-weight: 600; } ul { margin: 0; padding-left: 20px; } li { margin: 4px 0; }
</style></head><body><main>
<header><h1>${esc(title)}: before and after</h1><p>The same product, measured the same way before and after the work.</p></header>
${slider ? `<div class="pair"><img src="${shots.before}" alt="The first screen before"><img class="after" src="${shots.after}" alt="The first screen after"><span class="edge"></span><span class="tag b">Before</span><span class="tag a">After</span><input type="range" min="0" max="100" value="50" aria-label="Show more of before or after" oninput="this.parentElement.style.setProperty('--cut', this.value + '%')"></div>` : ""}
<section><h2>Measured</h2><table><thead><tr><th></th><th>Before</th><th>After</th></tr></thead><tbody>${rows}</tbody></table></section>
<section>${list("Fixed", change.fixed)}${list("Still open", change.open)}${list("New since the baseline", change.added)}${list("In states the baseline did not read", change.unread ?? [])}</section>
</main></body></html>
`;
}

/** Writes the proof beside the after report; returns the comparison as text, or why there is none. */
export function keepProof(after, folder, beforeDir, afterDir) {
  let before;
  try {
    before = JSON.parse(readFileSync(path.join(folder, beforeDir, "report.json"), "utf8")).report;
  } catch {
    return `No baseline in ${beforeDir}/ to compare with: run --before on the product as it was.`;
  }
  const change = compared(before, after);
  const width = after.widths[0]?.width;
  const shots = { before: picture(path.join(folder, beforeDir), width), after: picture(path.join(folder, afterDir), width) };
  const file = path.join(folder, afterDir, "proof.html");
  writeFileSync(file, proofPage(new URL(after.url).host || path.basename(folder), change, shots));
  return `${comparedText(change)}\nThe proof, to open or share: ${path.relative(folder, file)}`;
}
