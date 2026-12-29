// Whether a script was started as a command or imported. Both sides are real paths, so a
// symlinked folder (macOS /tmp and /var), a space in a path or a Windows drive still match;
// a plain string compare of the URL misses them, and the script then silently does nothing.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** `text` as one word of a shell command: as it is when plain, in single quotes when it has a space or a sign. */
export const quoted = (text) => (/^[\w@%+=:,./-]+$/.test(text) ? text : `'${String(text).replace(/'/g, `'\\''`)}'`);

/** A JSON file's content, or null when it is not there or cannot be read. */
export const readJson = (file) => {
  try {
    return file ? JSON.parse(readFileSync(file, "utf8")) : null;
  } catch {
    return null;
  }
};

/** The verdict a judge's text gives: the words after "Verdict:" on its first such line, marks of emphasis left out; null when it has none. */
export const verdictOf = (text) => String(text).match(/^[#*>_\s]*Verdict\**:?\**\s*(.+?)[*_\s]*$/im)?.[1] ?? null;

/** True when a script was asked for its usage. */
export const wantsHelp = (argv) => argv.includes("--help") || argv.includes("-h");

/** True when the module at `url` (its import.meta.url) is the script node was started with. */
export function isMain(url) {
  if (!process.argv[1]) return false;
  try {
    return fileURLToPath(url) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}
