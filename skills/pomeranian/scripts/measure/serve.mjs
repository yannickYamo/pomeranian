// Serves a project folder for the length of one command, so no run has to start a server,
// find a free port or notice it measured somebody else's page. The port comes from the
// folder's own path: the same folder gets the same address on every run, which is what lets
// the measure's record compare one run with the next.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
};
const FIRST_PORT = 20000;
const PORTS = 20000;
const TRIES = 25;

/** True when `target` names a folder or a file on disk rather than an address. */
export const onDisk = (target) => Boolean(target) && !/^[a-z][a-z0-9+.-]*:\/\//i.test(target) && existsSync(target);

/** The folder and the page inside it that `target` (a folder, or a file in one) names. */
export function located(target) {
  const full = path.resolve(target);
  return statSync(full).isDirectory() ? { root: full, page: "index.html" } : { root: path.dirname(full), page: path.basename(full) };
}

/** The port a folder is first tried on: the same for the same path, spread over PORTS. */
export const portOf = (root) => FIRST_PORT + (createHash("sha1").update(root).digest().readUInt32BE(0) % PORTS);

/** The file under `root` a request path names, or null when it would leave the folder or is not a file. */
export function fileFor(root, requested) {
  let name;
  try {
    name = decodeURIComponent(requested.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  const file = path.join(root, name.endsWith("/") ? `${name}index.html` : name);
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  return existsSync(file) && statSync(file).isFile() ? file : null;
}

const listen = (server, port) =>
  new Promise((resolve) => {
    server.once("error", () => resolve(false));
    server.listen(port, "127.0.0.1", () => resolve(true));
  });

/**
 * Serves the folder `target` names on this machine only. Resolves to the page's address and
 * a `close` to call when the command is done. A port in use is skipped for the next one.
 */
export async function serveFolder(target) {
  const { root, page } = located(target);
  const handler = (request, response) => {
    const file = fileFor(root, request.url ?? "/");
    if (!file) {
      response.writeHead(404, { "content-type": "text/plain" });
      response.end("not found");
      return;
    }
    // Never cached: the next measure must read the file as it is now.
    response.writeHead(200, {
      "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    response.end(readFileSync(file));
  };
  for (let n = 0; n < TRIES; n++) {
    const server = http.createServer(handler);
    const port = portOf(root) + n;
    if (await listen(server, port))
      return { url: `http://127.0.0.1:${port}/${page}`, root, close: () => new Promise((done) => server.close(done)) };
  }
  throw new Error(`no free port to serve ${root} on`);
}
