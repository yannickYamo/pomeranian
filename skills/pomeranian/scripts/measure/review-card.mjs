// pomeranian: the end-of-build review's card, read from its trace (trace.mjs writes it).

import { existsSync, readFileSync } from "node:fs";

// The end-of-build review (skills/pomeranian-review): required steps in order, then optional.
export const REVIEW = [
  ["scan", "the tools' detectors and measure"],
  ["layout", "structure critique: reading order, grouping, rhythm, edges"],
  ["type", "type critique: sizes, hierarchy, families, figures"],
  ["critique", "the second tool's critique, on the pictures"],
  ["polish", "polish applied"],
  ["finish", "finishing details: alignment, radii, wrapping, numerals, hit areas"],
  ["verdict", "a fresh verdict from someone who did not polish it"],
];
const REVIEW_OPTIONAL = [["motion", "motion review, when motion changed"]];
export const REVIEW_STEPS = new Set([...REVIEW, ...REVIEW_OPTIONAL].map(([id]) => id));
const COMPONENT = new Set(["scan", "finish", "verdict"]);

/** The last record of each review step in a trace file; unreadable lines are skipped. */
export function lastSteps(file) {
  const last = new Map();
  if (!existsSync(file)) return last;
  for (const text of readFileSync(file, "utf8").split("\n")) {
    if (!text.trim()) continue;
    try {
      const { event, data, status } = JSON.parse(text);
      if (event === "review_step") last.set(data.step, { ...data, status });
    } catch {
      // a line that is not JSON is skipped
    }
  }
  return last;
}

/** One mark per step and how many required steps are open or skipped. */
export function reviewCard(last, scope = "screen") {
  let open = 0;
  let skipped = 0;
  const line = ([id, what], required) => {
    const step = last.get(id);
    if (!step) {
      if (!required) return null;
      open++;
      return `✗ ${id}: never ran (${what})`;
    }
    // Only a completed step counts: one that failed or timed out is never a pass.
    if (step.status !== "completed") {
      open++;
      return `✗ ${id} (${step.tool}): ${step.status}, not completed`;
    }
    if (step.skipped && id === "verdict") {
      open++;
      return `✗ ${id} (${step.tool}): skipped, ${step.skipped}; a review needs its verdict`;
    }
    if (step.skipped) {
      skipped++;
      return `? ${id} (${step.tool}): skipped, ${step.skipped}; the owner's to judge`;
    }
    const head = `${id} (${step.tool}): ${step.findings} found, ${step.fixed} fixed`;
    const left = Array.isArray(step.left) && step.left.length ? `; left to the owner: ${step.left.join("; ")}` : "";
    return left ? `~ ${head}${left}` : `✓ ${head}`;
  };
  const lines = [
    ...REVIEW.map((s) => line(s, scope === "screen" || COMPONENT.has(s[0]))),
    ...REVIEW_OPTIONAL.map((s) => line(s, false)),
  ].filter(Boolean);
  return { lines, open, skipped };
}
