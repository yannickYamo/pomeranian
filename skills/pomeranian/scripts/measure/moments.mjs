// The brief's moments: the journey as the person lives it, each moment with what it should
// make them feel and the states it passes through. The Needs line retrieves candidate tools;
// the moments decide which of them a build uses, and where (assets/BRIEF.md, the Moments line).
//
//   - **Moments:** opens → oriented; saves the run → confident (pending, success, failure); streak fills → proud (peak)

/** The states a moment can pass through; each is a routing signal of the same name. */
export const STATES = ["pending", "success", "failure", "empty", "loading"];

// States a need implies though the brief may not name them: a form saves, a list starts
// empty and loads, a model's answer arrives late or not at all.
const IMPLIED = {
  forms: ["pending", "success", "failure"],
  widget: ["empty", "loading"],
  chart: ["empty", "loading"],
  figures: ["loading"],
  ai: ["loading", "failure"],
  firstRun: ["empty"],
};

/**
 * The Moments line read as moments: "name → feeling (state, state, peak)" between semicolons.
 * A semicolon inside the brackets belongs to the note there, not to the next moment.
 */
export function readMoments(line = "") {
  return String(line)
    .split(/;(?![^(]*\))/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [name, rest = ""] = part.split(/\s*(?:→|->)\s*/);
      const marks = (rest.match(/\(([^)]*)\)/)?.[1] ?? "").split(/[,;]/).map((x) => x.trim().toLowerCase());
      return {
        name: name.trim(),
        feeling: rest.replace(/\(.*\)/, "").trim(),
        states: marks.filter((x) => STATES.includes(x)),
        peak: marks.includes("peak"),
      };
    });
}

/**
 * The context's moments and states: each moment from the brief, every state a moment names or a
 * need implies set as a signal, and the peak moment taken as the delight when no Delight line
 * names one.
 */
export function withMoments(context, line) {
  const moments = readMoments(line);
  const states = new Set([
    ...moments.flatMap((m) => m.states),
    ...Object.entries(IMPLIED).flatMap(([need, implied]) => (context[need] ? implied : [])),
  ]);
  for (const state of STATES) context[state] = states.has(state);
  context.moments = moments;
  context.delight ||= moments.find((m) => m.peak)?.name ?? "";
  return context;
}

/** The moments a routed tool serves: one passing through a state its signals name, or the peak for a delight tool. */
export function momentsServed(signals, moments) {
  return moments.filter((m) => m.states.some((s) => signals.includes(s)) || (m.peak && signals.includes("delight"))).map((m) => m.name);
}
