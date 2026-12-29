// Serves a project folder for the length of one command, so no run has to start a server,
// find a free port or notice it measured somebody else's page. The port comes from the
// folder's own path: the same folder gets the same address on every run, which is what lets
// the measure's record compare one run with the next.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

/**
 * The folder a run on `root` keeps its record and pictures in. Typed from the project around
 * it (the folder that holds the brief or the run's own folder), that project: its route and
 * its last check read the record there. Typed from anywhere else, `root` itself.
 */
export function homeOf(root, typed = process.cwd()) {
  const around = root === typed || root.startsWith(typed + path.sep);
  return around && [".pomeranian", "BRIEF.md"].some((name) => existsSync(path.join(typed, name))) ? typed : root;
}

/**
 * The target as it is measured: the address of a file on this machine is that file (served,
 * so its styles and scripts load), and a local server typed without "http://" gets it.
 */
export function addressOf(target) {
  if (/^file:/i.test(target)) {
    try {
      const file = fileURLToPath(target);
      if (existsSync(file)) return file;
    } catch {
      // not a file's address: read as typed
    }
  }
  return !onDisk(target) && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(target) ? `http://${target}` : target;
}

const pagesOf = (dir) => readdirSync(dir).filter((name) => /\.html?$/i.test(name));
const bundled = (dir) => readdirSync(dir).some((name) => BUNDLERS.test(name));

// How far above its own folder a page reaches for the files it loads ("../style.css"), up to this many folders.
const CLIMB = 3;
// A stylesheet, a script or a picture the page loads; a link to another page ("<a href>") is not one.
const LOADED = /<(?:link|script|img|source)\b[^>]*?\b(?:href|src)\s*=\s*["']((?:\.\.\/)+)/gi;
// The top of a project: nothing a page loads is above it.
const TOP = [".pomeranian", ".git", "package.json"];
const climbOf = (file) => {
  const text = existsSync(file) ? readFileSync(file, "utf8") : "";
  return Math.min(CLIMB, Math.max(0, ...[...text.matchAll(LOADED)].map((found) => found[1].length / 3)));
};

/**
 * The folder and the page inside it that `target` (a folder, or a file in one) names. A folder
 * with no index.html and one page is that page, unless a bundler builds it. A page that
 * reaches above its own folder for its styles or scripts is served from the folder it
 * reaches, never above the top of its project, so they load.
 */
export function located(target) {
  const full = path.resolve(target);
  if (statSync(full).isDirectory()) {
    const pages = existsSync(path.join(full, "index.html")) || bundled(full) ? [] : pagesOf(full);
    return { root: full, page: pages.length === 1 ? pages[0] : "index.html" };
  }
  let root = path.dirname(full);
  for (let up = climbOf(full); up > 0 && path.dirname(root) !== root; up--) {
    if (TOP.some((name) => existsSync(path.join(root, name)))) break;
    root = path.dirname(root);
  }
  return { root, page: path.relative(root, full).split(path.sep).join("/") };
}

// A project a bundler builds is not what its visitors get: its source imports packages by
// name, which no browser resolves. What is served is the build it already made.
const BUNDLERS = /^(vite|astro|webpack|rollup|rsbuild|parcel)\.config\.[cm]?[jt]s$|^\.parcelrc$/;
const BUILDS = ["dist", "build", "out", "_site"];
const SOURCES = ["src", "index.html", "public"];

/** The newest change under `file` (a file or a folder), node_modules and dot folders apart. */
function newest(file) {
  if (!existsSync(file)) return 0;
  const stat = statSync(file);
  if (!stat.isDirectory()) return stat.mtimeMs;
  return readdirSync(file)
    .filter((name) => name !== "node_modules" && !name.startsWith("."))
    .reduce((latest, name) => Math.max(latest, newest(path.join(file, name))), 0);
}

/**
 * For a folder a bundler builds, the folder of its build and whether the source changed
 * after it; null for any other folder. A bundled project with no build throws, saying what
 * to do: nothing is built here, since a build is the project's own command to run.
 */
export function builtOf(root) {
  if (!readdirSync(root).some((name) => BUNDLERS.test(name))) return null;
  const made = BUILDS.map((name) => path.join(root, name)).find((dir) => existsSync(path.join(dir, "index.html")));
  if (!made)
    throw new Error(
      `${root} is built by a bundler and has no build yet (${BUILDS.join("/, ")}/): run its build and measure again, or measure the address of its dev server`,
    );
  const stale = Math.max(...SOURCES.map((name) => newest(path.join(root, name)))) > newest(made);
  return { dir: made, stale };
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
  // A hidden file or folder (.env, .git) is never a page's own: not served, wherever the root is.
  if (name.split("/").some((part) => part.startsWith(".") && part !== "." && part !== ".well-known")) return null;
  const file = path.join(root, name.endsWith("/") ? `${name}index.html` : name);
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  return existsSync(file) && statSync(file).isFile() ? file : null;
}

// A port in use is false, to try the next. Any other refusal (EPERM, EACCES: this machine
// allows no local server at all) is thrown with its code, since no other port will do.
export const listen = (server, port) =>
  new Promise((resolve, reject) => {
    server.once("error", (error) => (error.code === "EADDRINUSE" ? resolve(false) : reject(error)));
    server.listen(port, "127.0.0.1", () => resolve(true));
  });

const firstWord = (error) => String(error?.message ?? error).split(/\s/)[0];

/**
 * Serves the folder `target` names on this machine only. Resolves to the page's address and
 * a `close` to call when the command is done. A port in use is skipped for the next one.
 * A project a bundler builds is served from its build (`built` says which, and if it is stale).
 */
export async function serveFolder(target) {
  const { root: project, page } = located(target);
  // The project's folder stays the run's home (its record, its pictures); its build is what is read.
  const built = page === "index.html" ? builtOf(project) : null;
  const root = built?.dir ?? project;
  if (!existsSync(path.join(root, page))) {
    const pages = pagesOf(root);
    throw new Error(
      `no ${page} in ${root}: ${pages.length ? `name the page to read (${pages.slice(0, 6).join(", ")})` : "it has no page to read, so nothing was measured"}`,
    );
  }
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
    const port = portOf(project) + n;
    let open;
    try {
      open = await listen(server, port);
    } catch (error) {
      const refused = new Error(`this machine refuses a local server (${error.code ?? firstWord(error)}), so ${root} cannot be served`);
      refused.code = "SERVE_REFUSED";
      refused.page = path.join(root, page);
      throw refused;
    }
    if (open)
      return {
        url: `http://127.0.0.1:${port}/${encodeURI(page)}`,
        root: project,
        built,
        close: () => new Promise((done) => server.close(done)),
      };
  }
  throw new Error(`no free port to serve ${root} on`);
}
