// The before sheet: what an existing product is like before any change, on one page.
// `measure.mjs <url> --before` reads every state as usual, with the borrowed-parts probe
// on, and this writes what it found beside the pictures and the inventory in BEFORE_DIR:
// what fails or drags in the journey, what any product could have, where a picture of its
// own would serve, and what the product already ships. The brief is filled from it, the
// route reads its signals, and the proof at the end is measured against it.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { houseOf } from "../house.mjs";
import { BEFORE_DIR } from "./options.mjs";

const BORROWED = "borrowed: ";
const SLOT = "picture slot";
// What the first screen asks of a person, read at the widest width as loaded.
const FIRST_SCREEN = ["choices on the first screen (Hick)", "loud buttons on the first screen", "typefaces in use", "largest paint"];
const ICON_PACKAGES = /^(lucide|@heroicons|react-icons|@tabler\/icons|feather-icons|@fortawesome|@phosphor-icons|@iconify|@mui\/icons)/;
const SHOWN = 3;

/** Every finding of a level once, with how many states show it and its first examples. */
export function gathered(report, level, keep = () => true) {
  const found = new Map();
  for (const { states } of report.widths)
    for (const result of Object.values(states))
      for (const [key, items] of Object.entries(result[level] ?? {})) {
        if (!keep(key)) continue;
        const seen = found.get(key) ?? found.set(key, { states: 0, items: new Set() }).get(key);
        seen.states++;
        for (const item of items) seen.items.add(String(item));
      }
  return [...found].map(([key, { states, items }]) => ({ key, states, items: [...items] }));
}

const line = ({ key, items }, prefix = "") =>
  `- ${prefix}${key} (${items.length}): ${items.slice(0, SHOWN).join(" | ")}${items.length > SHOWN ? " …" : ""}`;

/** The icon and motion packages the project depends on: signals for which tools the work calls. */
export function packagesOf(folder) {
  try {
    const pkg = JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8"));
    return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  } catch {
    return [];
  }
}

/** The numbers the proof compares: failing and warning checks, borrowed parts, picture slots. */
export function counts(report) {
  const size = (list) => list.reduce((n, { items }) => n + items.length, 0);
  return {
    fail: gathered(report, "fail").length,
    warn: gathered(report, "warn").length,
    borrowed: size(gathered(report, "info", (key) => key.startsWith(BORROWED))),
    slots: size(gathered(report, "info", (key) => key === SLOT)),
  };
}

/** The states that neither failed nor warned at any width: what already works, to be kept. */
export function clean(report) {
  const dirty = new Set(
    report.widths.flatMap(({ states }) =>
      Object.entries(states)
        .filter(([, found]) => Object.keys(found.fail ?? {}).length || Object.keys(found.warn ?? {}).length)
        .map(([name]) => name),
    ),
  );
  return [...new Set(report.widths.flatMap(({ states }) => Object.keys(states)))].filter((name) => !dirty.has(name));
}

/** The sheet as text. `house` is what house.mjs read; `packages` the project's dependencies. */
export function beforeSheet(report, house, packages = []) {
  const states = report.widths.reduce((n, { states: all }) => n + Object.keys(all).length, 0);
  const loaded = report.widths[0]?.states["as loaded"]?.info ?? {};
  const first = FIRST_SCREEN.flatMap((key) =>
    Object.entries(loaded)
      .filter(([name]) => name.startsWith(key))
      .map(([name, items]) => `${name}: ${items[0]}`),
  );
  const borrowed = gathered(report, "info", (key) => key.startsWith(BORROWED)).map((f) => ({ ...f, key: f.key.slice(BORROWED.length) }));
  const slots = gathered(report, "info", (key) => key === SLOT).flatMap(({ items }) => items);
  const icons = packages.filter((name) => ICON_PACKAGES.test(name));
  const ships = [
    house.faces.length && `faces ${house.faces.map(([name]) => name).join(", ")}`,
    house.colours.length && `${house.colours.length} colour token(s)`,
    house.kit.length && `built with ${house.kit.join(", ")}`,
    icons.length && `icons from ${icons.join(", ")}`,
    house.files.length && `read first ${house.files.join(", ")}`,
  ].filter(Boolean);
  const part = (title, lines, none) => [title, ...(lines.length ? lines : [`- ${none}`])];
  return [
    `Before: ${report.url} (${states} state(s) at ${report.widths.map(({ width }) => width).join(", ")} px). Pictures and inventory: ${BEFORE_DIR}/`,
    ...part(
      "The journey, measured (fix these first):",
      [...gathered(report, "fail").map((f) => line(f, "FAIL ")), ...gathered(report, "warn").map((f) => line(f, "WARN "))],
      "nothing failed or warned in the states read",
    ),
    ...(first.length ? [`The first screen: ${first.join("; ")}`] : []),
    ...part(
      "What any product could have (make these its own; a line that says nothing true of this product is reworded to what it does, or cut, and each is listed in the hand-over with how to undo it):",
      borrowed.map((f) => line(f)),
      "nothing borrowed was found",
    ),
    ...part(
      "Picture slots (for a public page or a visited screen; a screen worked in all day stays plain):",
      slots.map((s) => `- ${s}`),
      "none found",
    ),
    `What it ships (kept, built on): ${ships.join("; ") || "nothing of its own yet"}`,
    `What already works (keep its order, names and presses; customers have learned them): ${clean(report).join(", ") || "no state read was free of findings"}`,
    report.stepped
      ? ""
      : "Not read: any state behind a press (empty, error, loading, a filled form). Walk the main journey with --steps to read them.",
    `After the work, the same measure with --compare ${BEFORE_DIR}/inventory.json proves nothing was lost.`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Writes the sheet and the report it was read from; returns the sheet. */
export function keepBefore(report, folder = process.cwd(), kept = BEFORE_DIR) {
  const sheet = beforeSheet(report, houseOf(folder), packagesOf(folder));
  const dir = path.join(folder, kept);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "sheet.md"), `${sheet}\n`);
  writeFileSync(
    path.join(dir, "report.json"),
    `${JSON.stringify({ at: new Date().toISOString(), counts: counts(report), report }, null, 1)}\n`,
  );
  return sheet;
}
