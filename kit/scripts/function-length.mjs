// Fails when any function in src/**/*.{ts,tsx} or a *.walk.mjs beside package.json is over 80 lines, counted as
// ESLint's max-lines-per-function counts them with skipBlankLines and skipComments.
// Parses with the parser Vite already ships, so the check adds no dependency.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { parseAst } from "vite";

const MAX = 80;
const root = new URL("..", import.meta.url).pathname;
let longest = { length: 0, where: "" };
const FUNCTIONS = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);

const walkDir = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walkDir(join(dir, e.name)) : /\.(ts|tsx)$/.test(e.name) ? [join(dir, e.name)] : [],
  );

// A line counts unless it is blank or holds only a comment (inside a block comment included).
function countedLines(source) {
  let inBlock = false;
  return source.split("\n").map((raw) => {
    const line = raw.trim();
    if (inBlock) {
      if (line.includes("*/")) inBlock = false;
      return !/\*\/\s*$/.test(line) && line.includes("*/");
    }
    if (line === "" || line.startsWith("//") || /^\{?\/\*.*\*\/\}?$/.test(line)) return false;
    if (line.startsWith("/*") || line.startsWith("{/*")) {
      inBlock = !line.includes("*/");
      return false;
    }
    return true;
  });
}

function check(file) {
  const source = readFileSync(file, "utf8");
  const lang = file.endsWith(".tsx") ? "tsx" : file.endsWith(".ts") ? "ts" : "js";
  const counted = countedLines(source);
  const lineOf = (offset) => source.slice(0, offset).split("\n").length;
  const failures = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (FUNCTIONS.has(node.type)) {
      const start = lineOf(node.start);
      const end = lineOf(node.end);
      const length = counted.slice(start - 1, end).filter(Boolean).length;
      const where = `${relative(root, file)}:${start} ${node.id?.name ?? "(anonymous)"}`;
      if (length > longest.length) longest = { length, where };
      if (length > MAX) failures.push(`${where} has ${length} lines (max ${MAX})`);
    }
    for (const value of Object.values(node)) if (value && typeof value === "object") visit(value);
  };
  visit(parseAst(source, { lang }));
  return failures;
}

// The kit's own walk, or the journey of a project started from the kit.
const walks = readdirSync(root).filter((name) => name.endsWith(".walk.mjs"));
const files = [...walkDir(join(root, "src")), ...walks.map((name) => join(root, name))];
const failures = files.flatMap(check);
for (const failure of failures) console.error(failure);
if (failures.length) process.exit(1);
console.log(`function length: ${files.length} files, longest ${longest.length} lines (${longest.where}), max ${MAX}`);
