// The folder server: one address per folder, nothing served from outside it.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import http from "node:http";
import { builtOf, fileFor, listen, located, onDisk, portOf, serveFolder } from "../measure/serve.mjs";

const folder = () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "serve-"));
  mkdirSync(path.join(root, "css"));
  writeFileSync(path.join(root, "index.html"), "<p>home</p>");
  writeFileSync(path.join(root, "css", "site.css"), "p{}");
  return root;
};

test("an address is not on disk; a folder and a page in it are, and name the same root", () => {
  const root = folder();
  assert.equal(onDisk("http://127.0.0.1:1/"), false);
  assert.equal(onDisk(path.join(root, "missing")), false);
  assert.deepEqual(located(root), { root, page: "index.html" });
  assert.deepEqual(located(path.join(root, "index.html")), { root, page: "index.html" });
});

test("a request never leaves the folder, and a folder path serves its index", () => {
  const root = folder();
  assert.equal(fileFor(root, "/"), path.join(root, "index.html"));
  assert.equal(fileFor(root, "/css/site.css?v=2"), path.join(root, "css", "site.css"));
  assert.equal(fileFor(root, "/../../etc/passwd"), null);
  assert.equal(fileFor(root, "/%2e%2e/%2e%2e/etc/passwd"), null);
  assert.equal(fileFor(root, "/css"), null);
  assert.equal(fileFor(root, "/%E0%A4%A"), null);
});

test("the same folder gets the same port, and a port in use is passed over", async () => {
  const root = folder();
  assert.equal(portOf(root), portOf(root));
  const first = await serveFolder(root);
  const second = await serveFolder(root);
  try {
    assert.equal(first.url, `http://127.0.0.1:${portOf(root)}/index.html`);
    assert.equal(second.url, `http://127.0.0.1:${portOf(root) + 1}/index.html`);
    const answer = await fetch(first.url);
    assert.equal(await answer.text(), "<p>home</p>");
    assert.equal(answer.headers.get("cache-control"), "no-store");
    assert.equal((await fetch(new URL("/nothing.js", first.url))).status, 404);
  } finally {
    await first.close();
    await second.close();
  }
});

test("a project a bundler builds is served from its build, never from its source", async () => {
  const root = folder();
  assert.equal(builtOf(root), null);
  writeFileSync(path.join(root, "vite.config.js"), "export default {}");
  // No build yet: the run is told what to do, and nothing is built for it.
  assert.throws(() => builtOf(root), /has no build yet/);
  mkdirSync(path.join(root, "dist"));
  writeFileSync(path.join(root, "dist", "index.html"), "<p>built</p>");
  assert.deepEqual(builtOf(root), { dir: path.join(root, "dist"), stale: false });
  const served = await serveFolder(root);
  try {
    assert.equal(served.root, root);
    assert.equal(await (await fetch(served.url)).text(), "<p>built</p>");
  } finally {
    await served.close();
  }
  // The source changed after the build was made.
  const later = new Date(Date.now() + 60000);
  utimesSync(path.join(root, "index.html"), later, later);
  assert.equal(builtOf(root).stale, true);
});

test("a port in use is skipped; a machine that refuses a server is said, not searched past", async () => {
  const taken = http.createServer();
  assert.equal(await listen(taken, 0), true);
  const port = taken.address().port;
  assert.equal(await listen(http.createServer(), port), false);
  taken.close();
  // A port below 1024 is refused to an ordinary user (EACCES), as a sandbox refuses any.
  if (process.getuid?.() !== 0) await assert.rejects(listen(http.createServer(), 1), (error) => error.code === "EACCES");
});
