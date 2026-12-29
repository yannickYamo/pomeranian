// Whether a script was started as a command or imported. Both sides are real paths, so a
// symlinked folder (macOS /tmp and /var), a space in a path or a Windows drive still match;
// a plain string compare of the URL misses them, and the script then silently does nothing.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** True when the module at `url` (its import.meta.url) is the script node was started with. */
/** `text` as one word of a shell command: as it is when plain, in single quotes when it has a space or a sign. */
export const quoted = (text) => (/^[\w@%+=:,./-]+$/.test(text) ? text : `'${String(text).replace(/'/g, `'\\''`)}'`);

export function isMain(url) {
  if (!process.argv[1]) return false;
  try {
    return fileURLToPath(url) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}
