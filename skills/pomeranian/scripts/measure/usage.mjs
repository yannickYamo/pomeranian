// pomeranian: what a run cost, read from its transcripts: how many turns it took, how much
// context each turn carried, what the turns were spent on, and how often it repeated itself.
// A turn replays the whole context, so cost is turns times context: both are counted here.

const KINDS = [
  ["measure", /measure\.mjs/],
  ["scan and critics", /scan\.mjs|impeccable|inspect\.mjs|lint\.mjs/],
  ["paperwork", /route\.mjs|result-check|trace\.mjs|house\.mjs|tool-use|run-cost/],
  ["read the guide", /(pomeranian|skills)\/[^ ]*\.(md|json)/],
  ["install, build, serve", /npm (i|install|run)|npx |vite|pnpm|yarn |curl |wget /],
];

/** What one tool call was for. */
export function kindOf(name, input = {}) {
  if (name === "Read") {
    const file = input.file_path ?? "";
    if (/\.(png|jpe?g|webp|gif)$/i.test(file)) return "look at pictures";
    return /(pomeranian|skills)\//.test(file) ? "read the guide" : "read the project";
  }
  if (name === "Write" || name === "Edit") return "write code";
  if (name === "Skill") return "load a skill";
  if (name === "Agent" || name === "Task") return "wait on an agent";
  if (name !== "Bash") return name;
  const command = input.command ?? "";
  return KINDS.find(([, pattern]) => pattern.test(command))?.[0] ?? "other shell";
}

const parsed = (line) => {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
};

/** The turns of one transcript: the context each replayed and the calls it made. A streamed message counts once. */
export function turnsOf(lines) {
  const turns = [];
  const seen = new Set();
  for (const entry of lines.map(parsed)) {
    const message = entry?.type === "assistant" && entry.message;
    if (!message?.usage) continue;
    const calls = (message.content ?? []).filter((part) => part?.type === "tool_use").map((part) => kindOf(part.name, part.input));
    if (seen.has(message.id)) {
      turns.at(-1).calls.push(...calls);
      continue;
    }
    seen.add(message.id);
    const { input_tokens: fresh = 0, cache_read_input_tokens: read = 0, cache_creation_input_tokens: written = 0 } = message.usage;
    turns.push({ context: fresh + read + written, read, written, out: message.usage.output_tokens ?? 0, calls });
  }
  return turns;
}

/** One agent's cost: turns, tokens replayed, the context carried, and turns by what they did. */
export function costOf(lines) {
  const turns = turnsOf(lines);
  const sum = (pick) => turns.reduce((n, turn) => n + pick(turn), 0);
  const spent = {};
  for (const turn of turns) {
    const kind = turn.calls[0] ?? "think or answer";
    spent[kind] ??= { turns: 0, tokens: 0 };
    spent[kind].turns++;
    spent[kind].tokens += turn.context;
  }
  const replayed = sum((turn) => turn.context);
  return {
    turns: turns.length,
    replayed,
    written: sum((turn) => turn.written),
    out: sum((turn) => turn.out),
    meanContext: turns.length ? Math.round(replayed / turns.length) : 0,
    peakContext: Math.max(0, ...turns.map((turn) => turn.context)),
    measures: sum((turn) => turn.calls.filter((call) => call === "measure").length),
    spent,
  };
}

/** A session's agents added up; the context figures are those of the agent that replayed most, where the build lives. */
export function sessionCost(agents) {
  const main = agents.reduce((most, agent) => (agent.replayed > most.replayed ? agent : most));
  const total = (key) => agents.reduce((n, agent) => n + agent[key], 0);
  return {
    ...main,
    agents: agents.length,
    turns: total("turns"),
    replayed: total("replayed"),
    out: total("out"),
    measures: total("measures"),
  };
}

/** Each budget line held against a cost: [{name, limit, value, over}]. */
export function heldTo(cost, budget) {
  return Object.entries(budget)
    .filter(([name]) => name in cost)
    .map(([name, limit]) => ({ name, limit, value: cost[name], over: cost[name] > limit }));
}
